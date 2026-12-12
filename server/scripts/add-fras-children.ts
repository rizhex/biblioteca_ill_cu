import 'dotenv/config';
import { Client as PgClient } from 'pg';

interface Options { dryRun: boolean; dictCode: string | null; limit: number; }

function parseArgs(): Options {
  const o: Options = { dryRun: false, dictCode: null, limit: 0 };
  for (const a of process.argv.slice(2)) {
    if (a === '--dry-run') o.dryRun = true;
    else if (a.startsWith('--dict=')) o.dictCode = a.slice(7);
    else if (a.startsWith('--limit=')) o.limit = parseInt(a.slice(8), 10);
  }
  return o;
}

const ENT: Record<string,string> = {
  amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',
  aacute:'á',eacute:'é',iacute:'í',oacute:'ó',uacute:'ú',
  Aacute:'Á',Eacute:'É',Iacute:'Í',Oacute:'Ó',Uacute:'Ú',
  ntilde:'ñ',Ntilde:'Ñ',uuml:'ü',rarr:'→',larr:'←',
};
function decodeEntities(s: string): string {
  return s.replace(/&([a-zA-Z]+);|&#(\d+);/g, (m, n, d) =>
    n ? (ENT[n] ?? m) : d ? String.fromCharCode(+d) : m);
}
function stripAndDecode(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

// Detecta <span ... data-mark="fras">■</span>TEXT
const FRAS_RE = /<span[^>]*\bdata-mark="fras"[^>]*>■<\/span>([^<]*)/g;

interface Frase { index: number; matchStart: number; matchEnd: number; rawText: string; cleanText: string; restHtml: string; }

function extractFrases(html: string): Frase[] {
  const result: Frase[] = [];
  let m: RegExpExecArray | null;
  FRAS_RE.lastIndex = 0;
  while ((m = FRAS_RE.exec(html)) !== null) {
    const leading = m[1];
    const trimmed = leading.trim();
    if (!trimmed) continue;
    const cleanText = trimmed.replace(/[.,;:]+$/, '').trim();
    if (!cleanText) continue;
    const matchStart = m.index;
    const matchEnd = m.index + m[0].length;
    const after = html.slice(matchEnd);
    const nextIdx = after.search(/<span[^>]*\bdata-mark="fras"[^>]*>/);
    const restHtml = (nextIdx >= 0 ? after.slice(0, nextIdx) : after).trim();
    result.push({ index: result.length, matchStart, matchEnd, rawText: trimmed.slice(0, 255), cleanText: cleanText.slice(0, 200), restHtml });
  }
  return result;
}

function expandTilde(text: string, headword: string): string {
  return text.replace(/~/g, headword).trim();
}

const GRAM_MAP: Record<string,string> = {
  'm':'sustantivo','f':'sustantivo','m.y f':'sustantivo','m.f':'sustantivo','m.o f':'sustantivo',
  'adj':'adjetivo','adj.sust':'adjetivo','sust./adj':'sustantivo',
  'adv':'adverbio','interj':'interjección',
  'loc':'locución sustantiva','loc.nom.':'locución sustantiva','loc.verb.':'locución verbal',
  'loc.adj.':'locución adjetiva','loc.adv.':'locución adverbial',
  'tr':'verbo','tr. y prnl':'verbo','prnl':'verbo','intr':'verbo','intr. y prnl':'verbo',
  'fpl':'sustantivo','mpl':'sustantivo','prep.':'preposición','pron.':'pronombre',
  'coloc':'colocación','parem':'paremia','fórm':'fórmula',
};

interface Cats { gramByCode: Map<string,string>; marks: Map<string,{groupKind:string}>; }

function extractGramId(restHtml: string, cats: Cats): string | null {
  const re = /<span[^>]*\bdata-mark="([^"]+)"[^>]*>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(restHtml)) !== null) {
    const info = cats.marks.get(m[1]);
    if (info?.groupKind === 'grammatical') {
      const code = GRAM_MAP[m[1]];
      if (code) return cats.gramByCode.get(code) ?? null;
    }
  }
  return null;
}

function extractRefs(restHtml: string): string[] {
  const refs: string[] = [];
  const re = /<span[^>]*\bdata-mark="(rem|sin|ant|voz)"[^>]*>[^<]*<\/span>\s*([^<.]+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(restHtml)) !== null) {
    const t = m[2].trim();
    if (t && t.length <= 200 && !refs.includes(t)) refs.push(t);
  }
  return refs;
}

async function main() {
  const opts = parseArgs();
  console.log('▶ Opciones:', opts);

  const pg = new PgClient(
    process.env.DATABASE_URL
      ? { connectionString: process.env.DATABASE_URL }
      : {
          host: process.env.DB_HOST ?? '127.0.0.1',
          port: Number(process.env.DB_PORT ?? 5432),
          user: process.env.DB_USER ?? '',
          password: process.env.DB_PASSWORD ?? '',
          database: process.env.DB_NAME ?? '',
        },
  );
  await pg.connect();
  console.log('✔ PostgreSQL conectada');

  try {
    const gramRows = await pg.query<{ id: string; code: string }>('SELECT id, code FROM grammatical_categories');
    const markRows = await pg.query<{ css_class: string; group_kind: string }>('SELECT css_class, group_kind FROM marks');
    const cats: Cats = {
      gramByCode: new Map(gramRows.rows.map(r => [r.code, r.id])),
      marks: new Map(markRows.rows.map(r => [r.css_class, { groupKind: r.group_kind }])),
    };

    const sources = opts.dictCode
      ? await pg.query<{ id: string; external_id: string; title: string }>(
          'SELECT id, external_id, title FROM dictionary_sources WHERE external_id = $1', [opts.dictCode])
      : await pg.query<{ id: string; external_id: string; title: string }>(
          'SELECT id, external_id, title FROM dictionary_sources WHERE external_id IS NOT NULL ORDER BY external_id');
    if (!sources.rows.length) throw new Error('No hay sources');

    console.log(`  ${sources.rows.length} diccionario(s)`);

    let T = { children: 0, senses: 0, refs: 0, parents: 0, skipped: 0, global: 0 };

    for (const src of sources.rows) {
      console.log(`\n▶ [${src.external_id}] ${stripAndDecode(src.title).slice(0, 60)}`);

      const rows = await pg.query<{
        sense_id: string; entry_id: string; entry_external: string; entry_legacy: string;
        headword: string; definition_html: string;
      }>(
        `SELECT s.id AS sense_id, le.id AS entry_id,
                le.external_id AS entry_external, le.legacy_id::text AS entry_legacy,
                (SELECT h.display_form FROM headwords h WHERE h.entry_id = le.id ORDER BY h.position LIMIT 1) AS headword,
                s.definition_html
           FROM senses s JOIN lexical_entries le ON le.id = s.entry_id
          WHERE le.source_id = $1 AND s.definition_html LIKE '%data-mark="fras"%'
          ORDER BY le.external_id, s.sense_number`,
        [src.id],
      );

      console.log(`  ${rows.rows.length} senses con fras`);

      for (const sense of rows.rows) {
        if (opts.limit > 0 && T.global >= opts.limit) break;
        T.global++;

        if (!sense.headword) { T.skipped++; continue; }
        if (sense.definition_html.includes('data-entry="')) { T.skipped++; continue; }

        const frases = extractFrases(sense.definition_html);
        if (!frases.length) continue;

        if (opts.dryRun) {
          for (const f of frases) {
            console.log(`    · ${sense.entry_external} (${sense.headword}) → "${f.cleanText}" ⇒ "${expandTilde(f.cleanText, sense.headword)}"`);
          }
          continue;
        }

        await pg.query('BEGIN');
        try {
          const childIds: string[] = [];
          for (let i = 0; i < frases.length; i++) {
            const f = frases[i];
            const childExt = `${sense.entry_legacy}-fras-${i}`.slice(0, 50);
            const expanded = expandTilde(f.cleanText, sense.headword);

            const existing = await pg.query<{ id: string }>(
              'SELECT id FROM lexical_entries WHERE source_id = $1 AND external_id = $2',
              [src.id, childExt],
            );
            let childId: string;
            if (existing.rows[0]) {
              childId = existing.rows[0].id;
            } else {
              const r = await pg.query<{ id: string }>(
                `INSERT INTO lexical_entries (source_id, external_id, parent_id, sort_order, manually_edited, legacy_id)
                 VALUES ($1,$2,$3,$4,false,$5) RETURNING id`,
                [src.id, childExt, sense.entry_id, 99999 + i, sense.entry_legacy],
              );
              childId = r.rows[0].id;
              T.children++;
              await pg.query(
                'INSERT INTO headwords (entry_id, display_form, reg_form, position) VALUES ($1,$2,$3,0)',
                [childId, expanded, f.cleanText],
              );
            }
            childIds.push(childId);

            if (f.restHtml.trim()) {
              const senseExists = await pg.query<{ id: string }>(
                'SELECT id FROM senses WHERE entry_id = $1 LIMIT 1', [childId]);
              if (!senseExists.rows[0]) {
                const gramId = extractGramId(f.restHtml, cats);
                const refs = extractRefs(f.restHtml);
                const defText = stripAndDecode(f.restHtml);
                const s = await pg.query<{ id: string }>(
                  `INSERT INTO senses (entry_id, sense_number, definition_text, definition_html, grammatical_category_id, legacy_id)
                   VALUES ($1,1,$2,$3,$4,$5) RETURNING id`,
                  [childId, defText, f.restHtml, gramId, sense.entry_legacy],
                );
                T.senses++;
                for (const rt of refs) {
                  await pg.query('INSERT INTO cross_references (sense_id, target_text) VALUES ($1,$2)', [s.rows[0].id, rt]);
                  T.refs++;
                }
              }
            }
          }

          let rebuilt = '';
          let cursor = 0;
          for (let i = 0; i < frases.length; i++) {
            const f = frases[i];
            rebuilt += sense.definition_html.slice(cursor, f.matchStart);
            rebuilt += `<span class="mark-fras" data-mark="fras" data-entry="${childIds[i]}">■ ${f.rawText}</span>`;
            cursor = f.matchEnd;
          }
          rebuilt += sense.definition_html.slice(cursor);

          await pg.query('UPDATE senses SET definition_html = $1 WHERE id = $2', [rebuilt, sense.sense_id]);
          T.parents++;
          await pg.query('COMMIT');
        } catch (err) {
          await pg.query('ROLLBACK');
          console.error(`    ✘ ${sense.entry_external}:`, err);
          throw err;
        }
      }
      if (opts.limit > 0 && T.global >= opts.limit) break;
    }

    console.log('\n═══════════════════════════════════════════════════');
    console.log(`Total: ${T.children} children, ${T.senses} senses, ${T.refs} refs, ${T.parents} parents, ${T.skipped} skipped`);
    if (opts.dryRun) console.log('(DRY RUN — no se escribió nada)');
    console.log('═══════════════════════════════════════════════════');
  } finally {
    await pg.end();
  }
}

main().catch(e => { console.error(e); process.exit(1); });
