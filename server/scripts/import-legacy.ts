import 'dotenv/config';
import * as mysql from 'mysql2/promise';
import { Client as PgClient } from 'pg';

// ============================================================
// Config
// ============================================================
interface Options {
  dryRun: boolean;
  limit: number;            // 0 = all
  dictCode: string | null;
  volumeSlug: string;
}

function parseArgs(): Options {
  const o: Options = { dryRun: false, limit: 0, dictCode: null, volumeSlug: 'volumen-1' };
  for (const a of process.argv.slice(2)) {
    if (a === '--dry-run') o.dryRun = true;
    else if (a.startsWith('--limit=')) o.limit = parseInt(a.slice(8), 10);
    else if (a.startsWith('--dict=')) o.dictCode = a.slice(7);
    else if (a.startsWith('--volume=')) o.volumeSlug = a.slice(9);
  }
  return o;
}

// ============================================================
// HTML entities
// ============================================================
const ENT: Record<string, string> = {
  amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',
  aacute:'á',eacute:'é',iacute:'í',oacute:'ó',uacute:'ú',
  Aacute:'Á',Eacute:'É',Iacute:'Í',Oacute:'Ó',Uacute:'Ú',
  ntilde:'ñ',Ntilde:'Ñ',uuml:'ü',Uuml:'Ü',
  rarr:'→',larr:'←',hellip:'…',mdash:'—',ndash:'–',
  ordf:'ª',ordm:'º',iquest:'¿',iexcl:'¡',laquo:'«',raquo:'»',
};
function decodeEntities(s: string): string {
  return s.replace(/&([a-zA-Z]+);|&#(\d+);|&#x([0-9a-fA-F]+);/g,
    (m, n, d, h) => n ? (ENT[n] ?? m) : d ? String.fromCharCode(+d) : h ? String.fromCharCode(parseInt(h, 16)) : m);
}

// ============================================================
// Parser
// ============================================================
const MARK_RE = /<marca\s+class="([^"]+)"[^>]*>([\s\S]*?)<\/marca>/g;

interface Segment { kind: 'text' | 'mark'; text?: string; cssClass?: string; innerText?: string; }

function parseSegments(html: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  MARK_RE.lastIndex = 0;
  while ((m = MARK_RE.exec(html)) !== null) {
    if (m.index > last) out.push({ kind: 'text', text: html.slice(last, m.index) });
    out.push({ kind: 'mark', cssClass: m[1], innerText: decodeEntities(m[2]) });
    last = m.index + m[0].length;
  }
  if (last < html.length) out.push({ kind: 'text', text: html.slice(last) });
  return out;
}

function stripHtml(html: string): string {
  const noMarks = html.replace(MARK_RE, (_: string, _c: string, inner: string) => decodeEntities(inner));
  return decodeEntities(noMarks).replace(/\s+/g, ' ').trim();
}

function normalizeHtml(html: string): string {
  return html.replace(MARK_RE, (_: string, cls: string, inner: string) => {
    const safe = cls.replace(/[^a-zA-Z0-9_-]/g, '_');
    return `<span class="mark-${safe}" data-mark="${cls}">${inner}</span>`;
  });
}

function splitSenses(html: string): string[] {
  const marks: string[] = [];
  const placeholder = html.replace(MARK_RE, (m) => `\u0000${marks.push(m) - 1}\u0000`);
  return placeholder
    .split('//')
    .map((p) => p.replace(/\u0000(\d+)\u0000/g, (_: string, i: string) => marks[+i]))
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

// ============================================================
// Catálogos
// ============================================================
interface MarkInfo { name: string; groupKind: string; }
interface Catalogs {
  gramByCode: Map<string, string>;
  geoByCode: Map<string, string>;
  marks: Map<string, MarkInfo>;
}

function gramCodeFromMark(cssClass: string): string | null {
  const m: Record<string, string> = {
    'm':'sustantivo','f':'sustantivo','m.y f':'sustantivo','m.f':'sustantivo','m.o f':'sustantivo',
    'adj':'adjetivo','adj.sust':'adjetivo','sust./adj':'sustantivo',
    'adv':'adverbio','interj':'interjección','loc':'locución sustantiva',
    'tr':'verbo','tr. y prnl':'verbo','prnl':'verbo','intr':'verbo','intr. y prnl':'verbo',
    'fpl':'sustantivo','mpl':'sustantivo','prep.':'preposición','pron.':'pronombre',
    'coloc':'colocación','parem':'paremia','fórm':'fórmula',
  };
  return m[cssClass] ?? null;
}
function geoCodeFromMark(cssClass: string): string | null {
  const m: Record<string,string> = { 'Cu':'Cuba','Occ':'Occidente','Orient':'Oriente','Am':'Americanismo' };
  return m[cssClass] ?? null;
}

interface SenseMeta {
  gramId: string | null;
  geoId: string | null;
  usageNotes: string | null;
  crossReferences: { targetText: string }[];
}

function extractMeta(html: string, cat: Catalogs, headword: string): SenseMeta {
  const segs = parseSegments(html);
  let gramId: string | null = null;
  let geoId: string | null = null;
  const notes: string[] = [];
  const refs: { targetText: string }[] = [];

  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    if (seg.kind !== 'mark') continue;
    const info = cat.marks.get(seg.cssClass!);
    if (!info) continue;

    if (info.groupKind === 'grammatical') {
      if (!gramId) {
        const code = gramCodeFromMark(seg.cssClass!);
        if (code) gramId = cat.gramByCode.get(code) ?? null;
      }
      // Preservar matiz (Masculino/Femenino/…) en usage_notes
      if (!notes.includes(info.name)) notes.push(info.name);
    } else if (info.groupKind === 'geographic') {
      if (!geoId) {
        const code = geoCodeFromMark(seg.cssClass!);
        if (code) geoId = cat.geoByCode.get(code) ?? null;
      }
      if (!notes.includes(info.name)) notes.push(info.name);
    } else if (info.groupKind === 'usage') {
      if (!notes.includes(info.name)) notes.push(info.name);
    } else if (info.groupKind === 'reference') {
      // Buscar el target en el siguiente texto o en la siguiente marca inline
      let target = '';
      for (let j = i + 1; j < segs.length; j++) {
        const next = segs[j];
        if (next.kind === 'text') {
          const t = next.text!.trim();
          if (!t) continue;
          const m = t.match(/^([^.]+?)(?:\.|$)/);
          if (m) {
          const candidate = m[1].trim();
          if (candidate.length > 0 && candidate.length <= 200) target = candidate;
        }
          break;
        } else if (next.kind === 'mark') {
          const ni = cat.marks.get(next.cssClass!);
          if (ni?.groupKind === 'inline') {
            const t = (next.innerText ?? '').trim();
            if (t) target = t;
          }
          break;
        }
      }
      if (target) {
        target = target.replace(/~/g, headword).trim();
        if (target && !refs.some((r) => r.targetText === target)) {
          refs.push({ targetText: target });
        }
      }
    }
  }

  return {
    gramId, geoId,
    usageNotes: notes.length ? notes.join(', ') : null,
    crossReferences: refs,
  };
}

// ============================================================
// DB helpers
// ============================================================
async function loadCatalogs(pg: PgClient): Promise<Catalogs> {
  const gram = await pg.query<{ id: string; code: string }>('SELECT id, code FROM grammatical_categories');
  const geo = await pg.query<{ id: string; code: string }>('SELECT id, code FROM geographic_usages');
  const marks = await pg.query<{ css_class: string; name: string; group_kind: string }>('SELECT css_class, name, group_kind FROM marks');
  return {
    gramByCode: new Map(gram.rows.map((r) => [r.code, r.id])),
    geoByCode: new Map(geo.rows.map((r) => [r.code, r.id])),
    marks: new Map(marks.rows.map((r) => [r.css_class, { name: r.name, groupKind: r.group_kind }])),
  };
}

async function getVolumeId(pg: PgClient, slug: string): Promise<string> {
  const r = await pg.query<{ id: string }>('SELECT id FROM volumes WHERE slug = $1', [slug]);
  if (!r.rows[0]) throw new Error(`Volumen "${slug}" no existe`);
  return r.rows[0].id;
}

async function upsertSource(pg: PgClient, dict: any, volumeId: string): Promise<string> {
  const ex = await pg.query<{ id: string }>('SELECT id FROM dictionary_sources WHERE external_id = $1', [dict.codigo]);
  const title = stripHtml(dict.nombre ?? '');
  if (ex.rows[0]) {
    await pg.query(
      `UPDATE dictionary_sources
         SET title=$2, "fullTitle"=$3, publishing_date=$4, author_name=$5, volume_id=$6
       WHERE id=$1`,
      [ex.rows[0].id, title, dict.nombre, dict.anno ? String(dict.anno) : null, dict.autorNombre, volumeId],
    );
    return ex.rows[0].id;
  }
  const r = await pg.query<{ id: string }>(
    `INSERT INTO dictionary_sources (external_id,title,"fullTitle",publishing_date,author_name,volume_id)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [dict.codigo, title, dict.nombre, dict.anno ? String(dict.anno) : null, dict.autorNombre, volumeId],
  );
  return r.rows[0].id;
}

async function getOrCreateEntry(pg: PgClient, sourceId: string, lemaId: number, headword: string): Promise<string> {
  const ex = await pg.query<{ id: string }>(
    'SELECT id FROM lexical_entries WHERE source_id = $1 AND external_id = $2',
    [sourceId, String(lemaId)],
  );
  if (ex.rows[0]) return ex.rows[0].id;
  const r = await pg.query<{ id: string }>(
    `INSERT INTO lexical_entries (source_id, external_id, sort_order, manually_edited, legacy_id)
     VALUES ($1,$2,$3,false,$4) RETURNING id`,
    [sourceId, String(lemaId), lemaId, String(lemaId)],
  );
  await pg.query('INSERT INTO headwords (entry_id, display_form, position) VALUES ($1,$2,0)',
    [r.rows[0].id, headword]);
  return r.rows[0].id;
}

async function createSense(
  pg: PgClient, entryId: string, senseNumber: number,
  html: string, text: string, meta: SenseMeta, legacyId: number,
): Promise<string> {
  const r = await pg.query<{ id: string }>(
    `INSERT INTO senses
       (entry_id, sense_number, definition_text, definition_html, usage_notes,
        grammatical_category_id, geographic_usage_id, legacy_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [entryId, senseNumber, text, normalizeHtml(html), meta.usageNotes,
     meta.gramId, meta.geoId, String(legacyId)],
  );
  const senseId = r.rows[0].id;
  for (const ref of meta.crossReferences) {
    await pg.query('INSERT INTO cross_references (sense_id, target_text) VALUES ($1,$2)',
      [senseId, ref.targetText.slice(0, 2000)]);
  }
  return senseId;
}

// ============================================================
// Main
// ============================================================
async function main() {
  const opts = parseArgs();
  console.log('▶ Opciones:', opts);

  const maria = await mysql.createConnection({
    host: process.env.MYSQL_HOST ?? '127.0.0.1',
    user: process.env.MYSQL_USER ?? 'etl',
    password: process.env.MYSQL_PASSWORD ?? '',
    database: process.env.MYSQL_DATABASE ?? 'diccionario',
    charset: 'utf8mb4',
  });
  console.log('✔ MariaDB conectada');

  const pgConfig = process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL }
    : {
        host: process.env.DB_HOST ?? '127.0.0.1',
        port: Number(process.env.DB_PORT ?? 5432),
        user: process.env.DB_USER ?? '',
        password: process.env.DB_PASSWORD ?? '',
        database: process.env.DB_NAME ?? '',
      };
  const pg = new PgClient(pgConfig);
  await pg.connect();
  console.log('✔ PostgreSQL conectada');

  try {
    const cat = await loadCatalogs(pg);
    console.log(`  catálogos: ${cat.gramByCode.size} gram, ${cat.geoByCode.size} geo, ${cat.marks.size} marcas`);

    const volumeId = await getVolumeId(pg, opts.volumeSlug);
    console.log(`  volumen ${opts.volumeSlug} = ${volumeId}`);

    let dicts: any[];
    if (opts.dictCode) {
      const [rows] = await maria.query(
        'SELECT id,codigo,nombre,anno,orden,autorNombre FROM diccionario WHERE codigo=?',
        [opts.dictCode],
      ) as any[];
      dicts = rows;
    } else {
      const [rows] = await maria.query(
        'SELECT id,codigo,nombre,anno,orden,autorNombre FROM diccionario ORDER BY orden,id',
      ) as any[];
      dicts = rows;
    }
    console.log(`  ${dicts.length} diccionario(s)`);

    let T = { entries: 0, senses: 0, refs: 0 };

    for (const dict of dicts) {
      console.log(`\n▶ [${dict.codigo}] ${stripHtml(dict.nombre ?? '').slice(0, 70)}`);

      if (opts.dryRun) {
        const [cnt] = await maria.query(
          `SELECT COUNT(DISTINCT lema_id) lemas, COUNT(*) defs,
                  SUM(texto LIKE '%//%') con_split
             FROM definicion WHERE diccionario_id=?`,
          [dict.id],
        ) as any[];
        console.log(`  [DRY] ${cnt[0].lemas} lemas, ${cnt[0].defs} defs, ${cnt[0].con_split} con //`);
        continue;
      }

      await pg.query('BEGIN');
      try {
        const sourceId = await upsertSource(pg, dict, volumeId);

        const [defs] = await maria.query(
          `SELECT d.id, d.lema_id, d.texto, d.verLema, l.texto AS lema_texto
             FROM definicion d JOIN lema l ON l.id = d.lema_id
            WHERE d.diccionario_id = ?
            ORDER BY d.lema_id, d.id`,
          [dict.id],
        ) as any[];

        let currentLema: number | null = null;
        let currentEntry: string | null = null;
        let senseN = 1;
        let entryCount = 0, senseCount = 0, refCount = 0, processed = 0;

        for (const def of defs) {
          if (opts.limit > 0 && processed >= opts.limit) break;
          processed++;

          if (def.lema_id !== currentLema) {
            currentLema = def.lema_id;
            currentEntry = await getOrCreateEntry(pg, sourceId, def.lema_id, def.lema_texto);
            senseN = 1;
            entryCount++;
          }

          for (const part of splitSenses(def.texto ?? '')) {
            const meta = extractMeta(part, cat, def.lema_texto);
            await createSense(pg, currentEntry!, senseN, part, stripHtml(part), meta, def.id);
            senseN++; senseCount++; refCount += meta.crossReferences.length;
          }
        }

        await pg.query('COMMIT');
        console.log(`  ✔ ${entryCount} entradas, ${senseCount} acepciones, ${refCount} refs`);
        T.entries += entryCount; T.senses += senseCount; T.refs += refCount;
      } catch (err) {
        await pg.query('ROLLBACK');
        console.error(`  ✘ Fallo en ${dict.codigo}:`, err);
        throw err;
      }
    }

    console.log('\n═══════════════════════════════════════════════════');
    console.log(`Total: ${T.entries} entradas, ${T.senses} acepciones, ${T.refs} refs`);
    if (opts.dryRun) console.log('(DRY RUN — no se escribió nada)');
    console.log('═══════════════════════════════════════════════════');
  } finally {
    await maria.end();
    await pg.end();
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
