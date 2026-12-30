import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CornerDownRight, Search as SearchIcon } from 'lucide-react';
import { useSearch, useSources } from '@/features/lexicon/hooks';
import {
  CenturyFilter,
  getPublishingCentury,
  type CenturyValue,
} from '@/features/lexicon/century-filter';

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const siglo = (params.get('siglo') ?? '') as CenturyValue;
  const [draft, setDraft] = useState(q);

  useEffect(() => { setDraft(q); }, [q]);

  const { data: sources = [] } = useSources();
  const { data: results = [], isLoading, isFetching } = useSearch(q, 20, siglo || undefined);

  function setSiglo(v: CenturyValue) {
    const p = new URLSearchParams(params);
    if (v) p.set('siglo', v); else p.delete('siglo');
    setParams(p, { replace: true });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (draft.trim()) p.set('q', draft.trim());
    if (siglo) p.set('siglo', siglo);
    setParams(p);
  }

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

      {q && sources.length > 0 && (
        <CenturyFilter value={siglo} onChange={setSiglo} sources={sources} />
      )}

      {!q && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
          Escribe al menos 2 caracteres para empezar.
        </div>
      )}

      {q && isLoading && <div className="text-sm text-muted-foreground">Buscando…</div>}

      {q && !isLoading && results.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
          {siglo ? (
            <>
              Sin resultados para <strong className="text-foreground">"{q}"</strong> en el siglo seleccionado.{' '}
              <button
                type="button"
                onClick={() => setSiglo('')}
                className="text-primary hover:underline"
              >
                Ver todos los siglos
              </button>
            </>
          ) : (
            <>Sin resultados para <strong className="text-foreground">"{q}"</strong>.</>
          )}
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
            {results.map((r) => {
              const century = getPublishingCentury(r.sourcePublishingDate);
              return (
                <li key={r.headwordId}>
                  <Link
                    to={`/tesoro/entries/${r.entryId}`}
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
                          to={`/tesoro/sources/${r.sourceId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="rounded-full bg-secondary px-2.5 py-0.5 text-[10px] font-medium text-secondary-foreground hover:bg-secondary/80"
                          title="Ver diccionario"
                        >
                          {r.sourceTitle ?? r.sourceFileName ?? 'diccionario'}
                        </Link>
                        {r.sourcePublishingDate && (
                          <span
                            className="text-[10px] text-muted-foreground"
                            title="Año de publicación"
                          >
                            {r.sourcePublishingDate}
                            {century ? ` · s. ${century}` : ''}
                          </span>
                        )}
                        <span className="text-[10px] text-muted-foreground">
                          {(r.similarity * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
