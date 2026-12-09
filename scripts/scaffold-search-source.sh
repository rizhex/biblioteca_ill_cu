#!/usr/bin/env bash
set -euo pipefail

if [ ! -d server ] || [ ! -d client ]; then
  echo "⚠️  Ejecuta desde la raíz del repo."
  exit 1
fi

echo "================================================================"
echo "  Search: mostrar diccionario + preview de definición"
echo "================================================================"

# ================================================================
echo "[1/4] Backend: SearchResultDto"
# ================================================================
cat > server/src/modules/lexicon/application/dto/lexicon-response.dto.ts.tmp <<'EOF'
import fs from 'node:fs';
const path = 'server/src/modules/lexicon/application/dto/lexicon-response.dto.ts';
let src = fs.readFileSync(path, 'utf8');
src = src.replace(
  /export interface SearchResultDto \{[\s\S]*?\n\}/,
  `export interface SearchResultDto {
  headwordId: string;
  entryId: string;
  displayForm: string;
  similarity: number;
  parentId: string | null;
  parentHeadword: string | null;
  sourceId: string;
  sourceTitle: string | null;
  sourceFileName: string | null;
  definitionPreview: string | null;
}`,
);
fs.writeFileSync(path, src);
console.log('  → SearchResultDto actualizado');
EOF
node server/src/modules/lexicon/application/dto/lexicon-response.dto.ts.tmp
rm server/src/modules/lexicon/application/dto/lexicon-response.dto.ts.tmp

# ================================================================
echo "[2/4] Backend: lexicon-query.service.ts → search()"
# ================================================================
cat > /tmp/patch-search.js <<'EOF'
const fs = require('node:fs');
const path = 'server/src/modules/lexicon/application/services/lexicon-query.service.ts';
let src = fs.readFileSync(path, 'utf8');

const newSearch = `async search(q: string, limit = 20): Promise<SearchResultDto[]> {
    if (!q || !q.trim()) return [];
    const trimmed = q.trim();
    const rows: any[] = await this.dataSource.query(
      \`SELECT h.id AS "headwordId", h.entry_id AS "entryId",
              h.display_form AS "displayForm",
              similarity(h.display_form, $1)::float AS similarity,
              le.parent_id AS "parentId",
              (SELECT string_agg(h2.display_form, ', ' ORDER BY h2.position)
                 FROM headwords h2 WHERE h2.entry_id = le.parent_id) AS "parentHeadword",
              ds.id AS "sourceId",
              ds.title AS "sourceTitle",
              ds.file_name AS "sourceFileName",
              (SELECT s.definition_text FROM senses s
                WHERE s.entry_id = le.id
                ORDER BY s.sense_number LIMIT 1) AS "definitionPreview"
         FROM headwords h
         JOIN lexical_entries le ON le.id = h.entry_id
         JOIN dictionary_sources ds ON ds.id = le.source_id
        WHERE h.display_form % $1 OR h.display_form ILIKE '%' || $1 || '%'
        ORDER BY similarity(h.display_form, $1) DESC, h.display_form ASC
        LIMIT $2\`,
      [trimmed, limit],
    );
    return rows.map((r) => ({
      headwordId: r.headwordId,
      entryId: r.entryId,
      displayForm: r.displayForm,
      similarity: Number(r.similarity),
      parentId: r.parentId,
      parentHeadword: r.parentHeadword,
      sourceId: r.sourceId,
      sourceTitle: r.sourceTitle,
      sourceFileName: r.sourceFileName,
      definitionPreview: r.definitionPreview,
    }));
  }`;

const re = /async search\([\s\S]*?\n  }\n(?=\n  async autocomplete)/;
if (!re.test(src)) {
  console.error('  ✗ No se encontró el método search() — ¿estructura distinta?');
  process.exit(1);
}
src = src.replace(re, () => newSearch);
fs.writeFileSync(path, src);
console.log('  → search() actualizado');
EOF
node /tmp/patch-search.js
rm /tmp/patch-search.js

# ================================================================
echo "[3/4] Frontend: types.ts"
# ================================================================
cat > /tmp/patch-types.js <<'EOF'
const fs = require('node:fs');
const path = 'client/src/features/lexicon/types.ts';
let src = fs.readFileSync(path, 'utf8');
src = src.replace(
  /export interface SearchResult \{[\s\S]*?\n\}/,
  `export interface SearchResult {
  headwordId: string;
  entryId: string;
  displayForm: string;
  similarity: number;
  parentId: string | null;
  parentHeadword: string | null;
  sourceId: string;
  sourceTitle: string | null;
  sourceFileName: string | null;
  definitionPreview: string | null;
}`,
);
fs.writeFileSync(path, src);
console.log('  → SearchResult actualizado');
EOF
node /tmp/patch-types.js
rm /tmp/patch-types.js

# ================================================================
echo "[4/4] Frontend: search.tsx"
# ================================================================
cat > client/src/pages/search.tsx <<'EOF'
import { Link, useSearchParams } from 'react-router-dom';
import { CornerDownRight, Search as SearchIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useSearch } from '@/features/lexicon/hooks';

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const [draft, setDraft] = useState(q);

  const { data: results = [], isLoading, isFetching } = useSearch(q);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (draft.trim()) p.set('q', draft.trim());
    setParams(p);
  }

  // Cuenta diccionarios distintos para mostrar un mini-summary
  const dictionariesFound = new Set(results.map((r) => r.sourceId)).size;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Búsqueda</h1>
        <p className="mt-1 text-muted-foreground">
          Búsqueda difusa: tolera erratas y variantes ortográficas.
        </p>
      </div>

      <form onSubmit={onSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <SearchIcon
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            autoFocus
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Escribe un lema…"
            className="h-11 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          />
        </div>
        <button
          type="submit"
          className="rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
        >
          Buscar
        </button>
      </form>

      {!q && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
          Escribe al menos 2 caracteres para empezar.
        </div>
      )}

      {q && isLoading && <div className="text-sm text-muted-foreground">Buscando…</div>}

      {q && !isLoading && results.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
          Sin resultados para <strong className="text-foreground">"{q}"</strong>.
        </div>
      )}

      {results.length > 0 && (
        <>
          <p className="text-xs text-muted-foreground">
            {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
            {dictionariesFound > 1 && (
              <> en <strong>{dictionariesFound}</strong> diccionarios</>
            )}
            {isFetching && <span className="ml-2 opacity-60">· actualizando…</span>}
          </p>

          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {results.map((r) => (
              <li key={r.headwordId}>
                <Link
                  to={`/entries/${r.entryId}`}
                  className="block px-5 py-4 transition hover:bg-muted/50"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-lg font-medium">{r.displayForm}</span>
                        {r.parentHeadword && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                            <CornerDownRight size={10} /> sub-entrada
                          </span>
                        )}
                      </div>

                      {r.parentHeadword && (
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Sub-entrada de: <span className="font-serif">{r.parentHeadword}</span>
                        </p>
                      )}

                      {r.definitionPreview && (
                        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                          {r.definitionPreview}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0 text-right">
                      <Link
                        to={`/sources/${r.sourceId}`}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-medium text-secondary-foreground hover:bg-secondary/80"
                        title="Ver diccionario"
                      >
                        {r.sourceTitle ?? r.sourceFileName ?? 'diccionario'}
                      </Link>
                      <span className="text-[10px] text-muted-foreground">
                        {(r.similarity * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
EOF

echo
echo "================================================================"
echo "  LISTO"
echo "================================================================"
cat <<'EOF'

Verifica el backend (recompila en watch mode):

  curl "http://localhost:3000/api/lexicon/search?q=abombar&limit=5" | jq

Deberías ver por cada resultado:
  {
    "headwordId": "...",
    "entryId": "...",
    "displayForm": "abombar",
    "similarity": 1.0,
    "parentId": null,
    "parentHeadword": null,
    "sourceId": "...",
    "sourceTitle": "1852 García de Arboleya",
    "sourceFileName": "1852 García de Arboleya CU.xml",
    "definitionPreview": "Entibiar"
  }

Frontend (recarga en caliente):

  npm run dev

Y en /search?q=abombar:
  • Cada resultado ahora muestra arriba a la derecha un chip con el
    nombre del diccionario (clicable → va al diccionario).
  • Debajo del lema, preview de la primera definición.
  • Si el resultado es una sub-entrada, badge "sub-entrada" + "de: X".
  • Al lado del input, resumen: "N resultados en M diccionarios".

Si un mismo lema existe en 2 diccionarios (ej. cuando importes el
segundo XML), verás dos filas con el mismo headword pero distinto
chip de diccionario y distinta definición — así se desambiguan.

EOF