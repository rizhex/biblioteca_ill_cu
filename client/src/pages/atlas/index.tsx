import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  ChevronLeft,
  MapPin,
  X,
  ChevronRight,
  Plus,
  ScrollText,
  Settings,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/auth.store';
import { listInformantes, listPaginas } from '@/features/atlas/api';
import type { Informante, PaginaHtml } from '@/features/atlas/types';

const PAGE_SIZE = 50;

export function AtlasSearchPage() {
  const user = useAuthStore((s) => s.user);
  const canAdmin = user?.role === 'admin';
  const canEdit = user?.role === 'admin' || user?.role === 'editor';
  const [searchParams, setSearchParams] = useSearchParams();
  const localidadId = searchParams.get('localidadId');
  const localidadNombre = searchParams.get('localidadNombre');

  const clearLocalidad = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('localidadId');
    next.delete('localidadNombre');
    next.delete('page');
    setSearchParams(next);
  };

  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<Informante[]>([]);
  const [loading, setLoading] = useState(false);
  const [paginas, setPaginas] = useState<PaginaHtml[]>([]);

  useEffect(() => {
    setPage(1);
  }, [q, localidadId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(() => {
      listInformantes(page, PAGE_SIZE, q || undefined, localidadId || undefined)
        .then((r) => {
          if (cancelled) return;
          setTotal(r.total);
          setItems(r.data);
        })
        .catch(() => {
          if (cancelled) return;
          setTotal(0);
          setItems([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, page, localidadId]);

  useEffect(() => {
    listPaginas()
      .then((rows) => setPaginas(rows ?? []))
      .catch(() => setPaginas([]));
  }, []);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
          ← Biblioteca
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight">
              Atlas Lingüístico
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Encuestas del Atlas Lingüístico de Cuba · {total} informante
              {total === 1 ? '' : 's'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canEdit && (
              <Link to="/atlas/informantes/new">
                <Button variant="secondary" size="sm">
                  <Plus size={14} /> Nuevo informante
                </Button>
              </Link>
            )}
            {canAdmin && (
              <Link to="/atlas/admin">
                <Button variant="secondary" size="sm">
                  <Settings size={14} /> Admin
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      {paginas.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {paginas.map((p) => (
            <Link
              key={p.codigo}
              to={`/atlas/paginas/${p.codigo}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
            >
              <BookOpen size={12} />
              {p.titulo || p.codigo}
            </Link>
          ))}
        </div>
      )}

      {localidadId && (
        <div className="inline-flex items-center gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-1.5 text-sm">
          <MapPin size={14} className="text-primary" />
          <span>{localidadNombre || `Localidad #${localidadId}`}</span>
          <button
            type="button"
            onClick={clearLocalidad}
            className="ml-1 text-muted-foreground hover:text-foreground"
            title="Quitar filtro"
          >
            <X size={12} />
          </button>
        </div>
      )}

      <div className="relative">
        <ScrollText
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar informante (nombre, entrevistador, lengua)…"
          autoFocus
          className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </div>

      {loading && !items.length && (
        <p className="text-sm text-muted-foreground">Cargando informantes…</p>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {!loading && items.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            {q
              ? 'No hay informantes que coincidan con la búsqueda.'
              : 'Todavía no hay informantes.'}
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((inf) => (
              <li key={inf.idInformante}>
                <Link
                  to={`/atlas/informantes/${inf.idInformante}`}
                  className="flex items-center gap-4 px-4 py-3 transition hover:bg-muted/50"
                >
                  <div className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                    <Users size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">
                      {inf.nombre || (
                        <span className="italic text-muted-foreground">(sin nombre)</span>
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                      {inf.sexo && <span>{inf.sexo}</span>}
                      {inf.edad && <span>{inf.edad} años</span>}
                      {inf.lenguaHabla && <span>{inf.lenguaHabla}</span>}
                      {inf.entrevistador && <span>entrevistador: {inf.entrevistador}</span>}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft size={14} /> Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {page} de {pages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= pages}
            onClick={() => setPage((p) => Math.min(pages, p + 1))}
          >
            Siguiente <ChevronRight size={14} />
          </Button>
        </div>
      )}
    </div>
  );
}
