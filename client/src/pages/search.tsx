import { Link, useSearchParams } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';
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
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {results.map((r) => (
            <li key={r.headwordId}>
              <Link
                to={`/entries/${r.entryId}`}
                className="flex items-center justify-between px-5 py-3 transition hover:bg-muted/50"
              >
                <span className="font-serif text-lg">{r.displayForm}</span>
                <span className="text-xs text-muted-foreground">
                  similitud {(r.similarity * 100).toFixed(0)}%
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {isFetching && !isLoading && (
        <div className="text-xs text-muted-foreground">Actualizando…</div>
      )}
    </div>
  );
}
