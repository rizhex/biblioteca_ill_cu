#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

STAMP=$(date +%Y%m%d-%H%M%S)
BACKUP=".backup-fase-c-$STAMP"
mkdir -p "$BACKUP"
echo "▶ Backups en $BACKUP/"
echo ""

bk() {
  if [[ -f "$1" ]]; then
    mkdir -p "$BACKUP/$(dirname "$1")"
    cp "$1" "$BACKUP/$1"
  fi
}

new_file() {
  local f="$1"; bk "$f"; mkdir -p "$(dirname "$f")"
  cat > "$f"
  echo "  ✔ creado: $f"
}

# ═══════════════════════════════════════════════════════════════
# 1) BACKEND — DTOs
# ═══════════════════════════════════════════════════════════════
bk server/src/modules/lexicon/application/dto/lexicon-response.dto.ts
python3 <<'PY'
import sys

def patch(path, replaces):
    c = open(path, encoding='utf-8').read()
    for old, new in replaces:
        if new in c:
            continue
        if old not in c:
            sys.exit(f"✘ {path}: no encontrado\n  {old[:120]!r}")
        c = c.replace(old, new, 1)
    open(path, 'w', encoding='utf-8').write(c)
    print(f"  ✔ {path}")

patch("server/src/modules/lexicon/application/dto/lexicon-response.dto.ts", [
    (
        "export interface CrossReferenceDto {\n  id: string;\n  text: string;\n  targetHeadwordId: string | null;\n}",
        "export interface CrossReferenceDto {\n  id: string;\n  text: string;\n  targetHeadwordId: string | null;\n  targetEntryId: string | null;\n}",
    ),
    (
        "export interface SenseDto {\n  id: string;\n  senseNumber: number;\n  grammaticalCategory: string | null;\n  semanticCategory: string | null;\n  geographicUsage: string | null;\n  definitionText: string | null;\n  etymology: string | null;\n  crossReferences: CrossReferenceDto[];\n}",
        "export interface SenseDto {\n  id: string;\n  senseNumber: number;\n  grammaticalCategory: string | null;\n  semanticCategory: string | null;\n  geographicUsage: string | null;\n  definitionText: string | null;\n  definitionHtml: string | null;\n  usageNotes: string | null;\n  etymology: string | null;\n  crossReferences: CrossReferenceDto[];\n}",
    ),
])
PY

# ═══════════════════════════════════════════════════════════════
# 2) BACKEND — LexiconQueryService (listMarks + getEntry extendido)
# ═══════════════════════════════════════════════════════════════
bk server/src/modules/lexicon/application/services/lexicon-query.service.ts
python3 <<'PY'
import sys, re

path = "server/src/modules/lexicon/application/services/lexicon-query.service.ts"
c = open(path, encoding='utf-8').read()

# 2.1 Tipar refsBySense con targetEntryId
old_refs_map = "const refsBySense = new Map<string, { id: string; text: string; targetHeadwordId: string | null }[]>();"
new_refs_map = "const refsBySense = new Map<string, { id: string; text: string; targetHeadwordId: string | null; targetEntryId: string | null }[]>();"
if new_refs_map not in c:
    if old_refs_map not in c:
        sys.exit("✘ refsBySense Map no encontrado")
    c = c.replace(old_refs_map, new_refs_map, 1)

# 2.2 Query de refs con join a headwords
old_refs_query = """      const refRows: any[] = await this.dataSource.query(
        `SELECT id, sense_id AS "senseId", target_text AS "text", target_headword_id AS "targetHeadwordId"
           FROM cross_references WHERE sense_id = ANY($1)`,
        [senseIds],
      );
      for (const r of refRows) {
        const list = refsBySense.get(r.senseId) ?? [];
        list.push({ id: r.id, text: r.text, targetHeadwordId: r.targetHeadwordId });
        refsBySense.set(r.senseId, list);
      }"""
new_refs_query = """      const refRows: any[] = await this.dataSource.query(
        `SELECT cr.id, cr.sense_id AS "senseId", cr.target_text AS "text",
                cr.target_headword_id AS "targetHeadwordId",
                h.entry_id AS "targetEntryId"
           FROM cross_references cr
           LEFT JOIN headwords h ON h.id = cr.target_headword_id
          WHERE cr.sense_id = ANY($1)`,
        [senseIds],
      );
      for (const r of refRows) {
        const list = refsBySense.get(r.senseId) ?? [];
        list.push({
          id: r.id,
          text: r.text,
          targetHeadwordId: r.targetHeadwordId,
          targetEntryId: r.targetEntryId ?? null,
        });
        refsBySense.set(r.senseId, list);
      }"""
if new_refs_query not in c:
    if old_refs_query not in c:
        sys.exit("✘ refs query no encontrada")
    c = c.replace(old_refs_query, new_refs_query, 1)

# 2.3 Query de sensesRows: añadir definition_html y usage_notes
old_senses = """              s.definition_text AS "definitionText",
              s.etymology"""
new_senses = """              s.definition_text AS "definitionText",
              s.definition_html AS "definitionHtml",
              s.usage_notes AS "usageNotes",
              s.etymology"""
if new_senses not in c:
    if old_senses not in c:
        sys.exit("✘ senses query no encontrada")
    c = c.replace(old_senses, new_senses, 1)

# 2.4 Mapping de senses: añadir definitionHtml y usageNotes
old_map = """      definitionText: s.definitionText,
      etymology: s.etymology,
      crossReferences: refsBySense.get(s.id) ?? [],"""
new_map = """      definitionText: s.definitionText,
      definitionHtml: s.definitionHtml ?? null,
      usageNotes: s.usageNotes ?? null,
      etymology: s.etymology,
      crossReferences: refsBySense.get(s.id) ?? [],"""
if new_map not in c:
    if old_map not in c:
        sys.exit("✘ senses mapping no encontrado")
    c = c.replace(old_map, new_map, 1)

# 2.5 Añadir listMarks() al final de la clase
if "async listMarks(" not in c:
    # Buscar el cierre de autocomplete y añadir listMarks después
    m = re.search(r"(async autocomplete\([^{]*\{[\s\S]*?\n  \})", c)
    if not m:
        sys.exit("✘ no se encontró el cierre de autocomplete()")
    listmarks = """
  async listMarks(): Promise<Array<{
    cssClass: string;
    name: string;
    styles: string | null;
    groupKind: string;
  }>> {
    return this.dataSource.query(`
      SELECT css_class AS "cssClass", name, styles, group_kind AS "groupKind"
        FROM marks
       ORDER BY sort_order
    `);
  }"""
    c = c[:m.end()] + listmarks + c[m.end():]

open(path, 'w', encoding='utf-8').write(c)
print("  ✔ lexicon-query.service.ts (listMarks + getEntry extendido)")
PY

# ═══════════════════════════════════════════════════════════════
# 3) BACKEND — LexiconController (endpoint GET /marks)
# ═══════════════════════════════════════════════════════════════
bk server/src/modules/lexicon/lexicon.controller.ts
python3 <<'PY'
import sys
path = "server/src/modules/lexicon/lexicon.controller.ts"
c = open(path, encoding='utf-8').read()

old = """  @Public() @Get('catalogs')
  @ApiOperation({ summary: 'Listado de catálogos (gramatical, semántica, geográfica)' })
  getCatalogs(): Promise<CatalogsResponseDto> {
    return this.catalogs.listAll();
  }"""
new = old + """

  @Public() @Get('marks')
  @ApiOperation({ summary: 'Catálogo de marcas del Tesoro (estilos y agrupación)' })
  getMarks() {
    return this.queryService.listMarks();
  }"""
if new in c:
    print("  ⏭  endpoint /marks ya existe")
else:
    if old not in c:
        sys.exit("✘ bloque getCatalogs no encontrado")
    c = c.replace(old, new, 1)
    open(path, 'w', encoding='utf-8').write(c)
    print("  ✔ lexicon.controller.ts (+GET /marks)")
PY

# ═══════════════════════════════════════════════════════════════
# 4) FRONTEND — instalar dompurify
# ═══════════════════════════════════════════════════════════════
echo ""
echo "▶ Instalando dompurify en client..."
(cd client && npm install dompurify --save)
echo "  ✔ dompurify instalado"

# ═══════════════════════════════════════════════════════════════
# 5) FRONTEND — types.ts
# ═══════════════════════════════════════════════════════════════
bk client/src/features/lexicon/types.ts
python3 <<'PY'
import sys
path = "client/src/features/lexicon/types.ts"
c = open(path, encoding='utf-8').read()

# 5.1 CrossReferenceDto
old_cr = """export interface CrossReferenceDto {
  id: string;
  text: string;
  targetHeadwordId: string | null;
}"""
new_cr = """export interface CrossReferenceDto {
  id: string;
  text: string;
  targetHeadwordId: string | null;
  targetEntryId: string | null;
}"""
if new_cr not in c:
    if old_cr not in c: sys.exit("✘ CrossReferenceDto no encontrado")
    c = c.replace(old_cr, new_cr, 1)

# 5.2 SenseDto
old_s = """export interface SenseDto {
  id: string;
  senseNumber: number;
  grammaticalCategory: string | null;
  semanticCategory: string | null;
  geographicUsage: string | null;
  definitionText: string | null;
  etymology: string | null;
  crossReferences: CrossReferenceDto[];
}"""
new_s = """export interface SenseDto {
  id: string;
  senseNumber: number;
  grammaticalCategory: string | null;
  semanticCategory: string | null;
  geographicUsage: string | null;
  definitionText: string | null;
  definitionHtml: string | null;
  usageNotes: string | null;
  etymology: string | null;
  crossReferences: CrossReferenceDto[];
}"""
if new_s not in c:
    if old_s not in c: sys.exit("✘ SenseDto no encontrado")
    c = c.replace(old_s, new_s, 1)

# 5.3 Mark interface al final
if "export interface Mark " not in c:
    c += """

export interface Mark {
  cssClass: string;
  name: string;
  styles: string | null;
  groupKind: 'grammatical' | 'geographic' | 'usage' | 'reference' | 'structural' | 'inline';
}
"""

open(path, 'w', encoding='utf-8').write(c)
print("  ✔ types.ts (Mark + SenseDto + CrossReferenceDto)")
PY

# ═══════════════════════════════════════════════════════════════
# 6) FRONTEND — api.ts
# ═══════════════════════════════════════════════════════════════
bk client/src/features/lexicon/api.ts
python3 <<'PY'
import sys
path = "client/src/features/lexicon/api.ts"
c = open(path, encoding='utf-8').read()

# 6.1 Import de Mark
old_imp = """import type {
  EntryDetail,
  PaginatedEntries,
  SearchResult,
  SourceDetail,
  SourceListItem,
  VolumeListItem,
  VolumeDetail,
} from './types';"""
new_imp = """import type {
  EntryDetail,
  Mark,
  PaginatedEntries,
  SearchResult,
  SourceDetail,
  SourceListItem,
  VolumeListItem,
  VolumeDetail,
} from './types';"""
if new_imp not in c:
    if old_imp not in c: sys.exit("✘ import types no encontrado")
    c = c.replace(old_imp, new_imp, 1)

# 6.2 listMarks en lexiconApi
if "listMarks:" not in c:
    old = "  myAssignments: () => api<SourceListItem[]>('/lexicon/me/assignments'),\n};"
    new = "  myAssignments: () => api<SourceListItem[]>('/lexicon/me/assignments'),\n\n  listMarks: () => api<Mark[]>('/lexicon/marks'),\n};"
    if old not in c:
        sys.exit("✘ bloque lexiconApi no encontrado")
    c = c.replace(old, new, 1)

open(path, 'w', encoding='utf-8').write(c)
print("  ✔ api.ts (listMarks)")
PY

# ═══════════════════════════════════════════════════════════════
# 7) FRONTEND — hooks.ts (useMarks)
# ═══════════════════════════════════════════════════════════════
bk client/src/features/lexicon/hooks.ts
python3 <<'PY'
import sys
path = "client/src/features/lexicon/hooks.ts"
c = open(path, encoding='utf-8').read()

if "export function useMarks" not in c:
    c += """

export function useMarks() {
  return useQuery({
    queryKey: ['lexicon', 'marks'],
    queryFn: lexiconApi.listMarks,
    staleTime: 30 * 60_000,
  });
}
"""
    open(path, 'w', encoding='utf-8').write(c)
    print("  ✔ hooks.ts (+useMarks)")
else:
    print("  ⏭  useMarks ya existe")
PY

# ═══════════════════════════════════════════════════════════════
# 8) FRONTEND — MarksRenderer (nuevo)
# ═══════════════════════════════════════════════════════════════
if [[ -f client/src/features/lexicon/marks-renderer.tsx ]]; then
  echo "  ⏭  marks-renderer.tsx ya existe"
else
  new_file client/src/features/lexicon/marks-renderer.tsx <<'TSX'
import { useMemo } from 'react';
import DOMPurify from 'dompurify';
import { useMarks } from './hooks';
import type { Mark } from './types';

interface Props {
  html: string;
  className?: string;
}

export function MarksRenderer({ html, className }: Props) {
  const { data: marks = [] } = useMarks();

  const marksByClass = useMemo(() => {
    const map = new Map<string, Mark>();
    for (const m of marks) map.set(m.cssClass, m);
    return map;
  }, [marks]);

  const rendered = useMemo(() => {
    const clean = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['span', 'i', 'b', 'em', 'strong', 'br', 'sup', 'sub'],
      ALLOWED_ATTR: ['class', 'data-mark'],
    });
    const doc = new DOMParser().parseFromString(clean, 'text/html');
    doc.querySelectorAll<HTMLSpanElement>('span[data-mark]').forEach((span) => {
      const cssClass = span.getAttribute('data-mark') || '';
      const mark = marksByClass.get(cssClass);
      if (!mark) return;
      if (mark.styles) {
        mark.styles.split(';').forEach((rule) => {
          const [prop, val] = rule.split(':').map((s) => s.trim());
          if (prop && val) span.style.setProperty(prop, val);
        });
      }
      if (mark.name) span.title = mark.name;
    });
    return doc.body.innerHTML;
  }, [html, marksByClass]);

  return (
    <span
      className={className ?? 'font-serif text-lg leading-relaxed'}
      dangerouslySetInnerHTML={{ __html: rendered }}
    />
  );
}
TSX
fi

# ═══════════════════════════════════════════════════════════════
# 9) FRONTEND — entry-detail.tsx (render + usageNotes + refs clicables)
# ═══════════════════════════════════════════════════════════════
bk client/src/pages/entry-detail.tsx
python3 <<'PY'
import sys
path = "client/src/pages/entry-detail.tsx"
c = open(path, encoding='utf-8').read()

# 9.1 Import MarksRenderer
if "marks-renderer" not in c:
    old = "import { useEntry, useSource } from '@/features/lexicon/hooks';"
    new = "import { useEntry, useSource } from '@/features/lexicon/hooks';\nimport { MarksRenderer } from '@/features/lexicon/marks-renderer';"
    if old not in c: sys.exit("✘ import de hooks no encontrado")
    c = c.replace(old, new, 1)

# 9.2 Chip de usageNotes
old_chips = """            <div className="flex flex-wrap items-center gap-2">
              {sense.grammaticalCategory && <Chip icon={Type} label={sense.grammaticalCategory} tone="gram" />}
              {sense.semanticCategory && <Chip icon={Tag} label={sense.semanticCategory} tone="sem" />}
              {sense.geographicUsage && <Chip icon={MapPin} label={sense.geographicUsage} tone="geo" />}
            </div>"""
new_chips = """            <div className="flex flex-wrap items-center gap-2">
              {sense.grammaticalCategory && <Chip icon={Type} label={sense.grammaticalCategory} tone="gram" />}
              {sense.semanticCategory && <Chip icon={Tag} label={sense.semanticCategory} tone="sem" />}
              {sense.geographicUsage && <Chip icon={MapPin} label={sense.geographicUsage} tone="geo" />}
              {sense.usageNotes && (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                  {sense.usageNotes}
                </span>
              )}
            </div>"""
if new_chips not in c:
    if old_chips not in c: sys.exit("✘ chips de categorías no encontrados")
    c = c.replace(old_chips, new_chips, 1)

# 9.3 Render de la definición
old_def = """            {sense.definitionText && (
              <p className="font-serif text-lg leading-relaxed">{sense.definitionText}</p>
            )}"""
new_def = """            {sense.definitionHtml ? (
              <MarksRenderer html={sense.definitionHtml} />
            ) : sense.definitionText ? (
              <p className="font-serif text-lg leading-relaxed">{sense.definitionText}</p>
            ) : null}"""
if new_def not in c:
    if old_def not in c: sys.exit("✘ bloque de definición no encontrado")
    c = c.replace(old_def, new_def, 1)

# 9.4 Refs clicables
old_refs = """                {sense.crossReferences.map((ref) => (
                  <span
                    key={ref.id}
                    className="inline-flex items-center gap-1 rounded-full bg-ref-bg px-2.5 py-1 text-xs font-medium text-ref-fg"
                  >
                    {ref.text} <ArrowUpRight size={11} />
                  </span>
                ))}"""
new_refs = """                {sense.crossReferences.map((ref) =>
                  ref.targetEntryId ? (
                    <Link
                      key={ref.id}
                      to={`/tesoro/entries/${ref.targetEntryId}`}
                      className="inline-flex items-center gap-1 rounded-full bg-ref-bg px-2.5 py-1 text-xs font-medium text-ref-fg transition hover:brightness-95"
                      title={`Ir a "${ref.text}"`}
                    >
                      {ref.text} <ArrowUpRight size={11} />
                    </Link>
                  ) : (
                    <span
                      key={ref.id}
                      className="inline-flex items-center gap-1 rounded-full bg-ref-bg px-2.5 py-1 text-xs font-medium text-ref-fg"
                      title="Remisión sin resolver"
                    >
                      {ref.text}
                    </span>
                  ),
                )}"""
if new_refs not in c:
    if old_refs not in c: sys.exit("✘ bloque de crossReferences no encontrado")
    c = c.replace(old_refs, new_refs, 1)

open(path, 'w', encoding='utf-8').write(c)
print("  ✔ entry-detail.tsx (marks + usageNotes + refs clicables)")
PY

# ═══════════════════════════════════════════════════════════════
# 10) SQL de resolución de refs (para correr en el server)
# ═══════════════════════════════════════════════════════════════
if [[ -f scripts/resolve-xrefs.sql ]]; then
  echo "  ⏭  scripts/resolve-xrefs.sql ya existe"
else
  new_file scripts/resolve-xrefs.sql <<'SQL'
-- Resolver target_headword_id para cross_references sin resolver.
-- Estrategia 1: mismo diccionario (source_id).
-- Es idempotente: solo toca filas con target_headword_id NULL.

WITH resolved AS (
  SELECT cr.id AS ref_id, h.id AS hw_id
    FROM cross_references cr
    JOIN senses s ON s.id = cr.sense_id
    JOIN lexical_entries le ON le.id = s.entry_id
    JOIN lexical_entries le2 ON le2.source_id = le.source_id
    JOIN headwords h ON h.entry_id = le2.id
   WHERE cr.target_headword_id IS NULL
     AND lower(trim(h.display_form)) = lower(trim(cr.target_text))
)
UPDATE cross_references
   SET target_headword_id = resolved.hw_id
  FROM resolved
 WHERE cross_references.id = resolved.ref_id;

-- Reporte de resultado
SELECT COUNT(*) FILTER (WHERE target_headword_id IS NULL) AS sin_resolver,
       COUNT(*) FILTER (WHERE target_headword_id IS NOT NULL) AS resueltas
  FROM cross_references;
SQL
fi

# ═══════════════════════════════════════════════════════════════
# 11) Verificación tsc
# ═══════════════════════════════════════════════════════════════
echo ""
echo "▶ Verificando server (tsc)..."
(cd server && npx tsc --noEmit)
echo "  ✔ server OK"

echo ""
echo "▶ Verificando client (tsc)..."
(cd client && npx tsc -b --noEmit)
echo "  ✔ client OK"

# ═══════════════════════════════════════════════════════════════
# 12) Commit (sin push; el push lo haces tú con el token)
# ═══════════════════════════════════════════════════════════════
echo ""
echo "▶ Commit..."
rm -rf .backup-fase-c-*

git add -A
git commit -m "feat(tesoro): render de marks + refs clicables (Vol I)

- GET /api/lexicon/marks: catálogo público de marcas
- getEntry devuelve definitionHtml, usageNotes y targetEntryId por ref
- <MarksRenderer> (frontend): aplica marks.styles + tooltip + DOMPurify
- entry-detail usa el renderer y hace clicables las remisiones resueltas
- scripts/resolve-xrefs.sql: UPDATE idempotente para target_headword_id"

echo ""
echo "═══════════════════════════════════════════════════════════════"
echo " ✔ Fase C aplicada y commiteada en local"
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "Siguiente:"
echo ""
echo "  1) Push desde tu Mac (pega tu token en el prompt):"
echo "       git push origin main"
echo ""
echo "  2) En el server:"
echo "       ssh tadmin@tesoro"
echo "       cd ~/biblioteca_ill_cu"
echo "       git pull origin main"
echo ""
echo "  3) Resolver refs en el server (una vez, tras el pull):"
echo "       cd server"
echo "       source <(grep -E '^DB_(HOST|PORT|USER|PASSWORD|NAME)=' .env | sed 's/^/export /')"
echo "       PGPASSWORD=\"\$DB_PASSWORD\" psql -h \"\$DB_HOST\" -U \"\$DB_USER\" -d \"\$DB_NAME\" -f ../scripts/resolve-xrefs.sql"
echo ""
echo "  4) Rebuild + restart:"
echo "       cd server && npm run build"
echo "       cd ../client && npm run build"
echo "       sudo systemctl restart biblioteca.service"
echo "       sudo systemctl reload nginx"
