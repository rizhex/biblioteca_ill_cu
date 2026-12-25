import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, ScrollText } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/auth.store';
import { searchLemas, type LemaSearchItem } from '@/features/digecu/api';

const PAGE_SIZE = 50;

export function DigecuSearchPage() {
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === 'admin' || user?.role === 'editor';

  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<LemaSearchItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { setPage(1); }, [q]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(() => {
      searchLemas(q, page, PAGE_SIZE)
        .then((r) => { if (cancelled) return; setTotal(r.total); setItems(r.items); })
        .catch(() => { if (cancelled) return; setTotal(0); setItems([]); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [q, page]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
          ← Biblioteca
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight">DIGECU</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Diccionario Geolectal de Cuba · {total} lema{total === 1 ? '' : 's'}
            </p>
          </div>
          {canEdit && (
            <div className="flex flex-wrap gap-2">
              <Link to="/digecu/new">
                <Button variant="secondary" size="sm">
                  <Plus size={14} /> Nuevo lema
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="relative">
        <ScrollText size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar lema…"
          autoFocus
          className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </div>

      {loading && !items.length && <p className="text-sm text-muted-foreground">Cargando lemas…</p>}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {!loading && items.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            {q ? 'No hay lemas que coincidan con la búsqueda.' : 'Todavía no hay lemas.'}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((l) => (
              <li key={l.id_lema}>
                <Link
                  to={`/digecu/${l.id_lema}`}
                  className="block px-5 py-3 transition hover:bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-serif text-lg font-medium shrink-0">
                      {l.lema ?? '—'}{l.exclamacion ? ' !' : ''}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {l.definiciones} definici{l.definiciones === 1 ? 'ón' : 'ones'}
                    </span>
                    <ChevronRight size={14} className="ml-auto text-muted-foreground shrink-0" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Página {page} de {pages} · {total} lema{total === 1 ? '' : 's'}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
            >
              <ChevronLeft size={14} /> Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(pages, p + 1))}
              disabled={page >= pages}
            >
              Siguiente <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
