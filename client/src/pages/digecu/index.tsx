import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { searchLemas, type LemaSearchItem } from '@/features/digecu/api';

const PAGE_SIZE = 20;

export function DigecuSearchPage() {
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
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">DIGECU</h1>
        <p className="mt-1 text-muted-foreground">
          Diccionario Geolectal de Cuba · {total} lema{total === 1 ? '' : 's'}
        </p>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar lema…" autoFocus
          className="w-full rounded-md border border-border bg-card pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
      </div>

      {loading && items.length === 0 && (
        <div className="text-sm text-muted-foreground">Cargando…</div>
      )}
      {!loading && items.length === 0 && (
        <div className="text-sm text-muted-foreground">Sin resultados.</div>
      )}

      {items.length > 0 && (
        <div className="rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/40 text-left">
              <tr>
                <th className="px-4 py-2 font-medium">Lema</th>
                <th className="px-4 py-2 font-medium text-right">Def.</th>
              </tr>
            </thead>
            <tbody>
              {items.map((l) => (
                <tr key={l.id_lema} className="border-b border-border last:border-0 hover:bg-muted/20">
                  <td className="px-4 py-2">
                    <Link to={`/digecu/${l.id_lema}`} className="font-medium text-primary hover:underline">
                      {l.lema ?? '—'}
                    </Link>
                  </td>
                  <td className="px-4 py-2 text-right text-muted-foreground">{l.definiciones}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Página {page} de {pages}</span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}
              className="rounded-md border border-border px-3 py-1 disabled:opacity-40">Anterior</button>
            <button disabled={page >= pages} onClick={() => setPage((p) => p + 1)}
              className="rounded-md border border-border px-3 py-1 disabled:opacity-40">Siguiente</button>
          </div>
        </div>
      )}
    </div>
  );
}
