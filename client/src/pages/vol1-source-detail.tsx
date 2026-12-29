import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Camera, ChevronLeft, ChevronRight, Info, Pencil, Plus, ScrollText } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/auth.store';
import { listVol1Lemas, type Vol1LemaList } from '@/features/vol1/api';
import { Vol1MarksStyle } from '@/features/vol1/marks-css';
import { CoverPhoto } from '@/features/lexicon/source-card';
import { SourceDetailsModal } from '@/features/lexicon/source-details-modal';
import { SourcePhotosModal } from '@/features/lexicon/source-photos-modal';

const PAGE_SIZE = 50;

export function Vol1SourceDetailView({ source }: { source: any }) {
  const { id } = useParams<{ id: string }>();
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page') ?? '1');
  const q = params.get('q') ?? '';
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === 'admin' || user?.role === 'editor';

  const [data, setData] = useState<Vol1LemaList | null>(null);
  const [loading, setLoading] = useState(true);
  const [showDetails, setShowDetails] = useState(false);
  const [showPhotos, setShowPhotos] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    listVol1Lemas(id, q || undefined, page, PAGE_SIZE)
      .then((r) => { if (!cancelled) setData(r); })
      .catch(() => { if (!cancelled) setData({ total: 0, page, limit: PAGE_SIZE, items: [] }); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, q, page]);

  function setPage(next: number) {
    const p = new URLSearchParams(params);
    p.set('page', String(next));
    setParams(p);
  }
  function setQuery(next: string) {
    const p = new URLSearchParams(params);
    if (next) p.set('q', next); else p.delete('q');
    p.set('page', '1');
    setParams(p);
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const currentPage = data?.page ?? page;

  return (
    <div className="space-y-6 animate-fade-in">
      <Vol1MarksStyle />
      <div>
        {source.volumeSlug && source.volumeTitle ? (
          <Link
            to={`/tesoro/volumes/${source.volumeSlug}`}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← {source.volumeTitle}
          </Link>
        ) : (
          <Link to="/tesoro/sources" className="text-sm text-muted-foreground hover:text-foreground">
            ← Diccionarios
          </Link>
        )}
        <div className="mt-2 flex flex-wrap items-start gap-4">
          <div className="flex flex-1 min-w-0 gap-4">
            <div className="shrink-0">
              <CoverPhoto coverFilename={source.coverFilename} width={64} height={80} />
            </div>
            <div className="min-w-0 flex-1">
              <h1
                className="font-serif text-3xl font-semibold tracking-tight"
                dangerouslySetInnerHTML={{ __html: source.title ?? source.fileName ?? '' }}
              />
              {source.fullTitle && (
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{source.fullTitle}</p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span>{data?.total ?? '…'} lema{(data?.total ?? 0) === 1 ? '' : 's'}</span>
                {data?.definicionesTotal !== undefined && (
                  <>
                    <span>·</span>
                    <span>
                      {data.definicionesTotal} definici{data.definicionesTotal === 1 ? 'ón' : 'ones'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowDetails(true)}>
              <Info size={14} /> Detalles
            </Button>
            {user?.role === 'admin' && (
              <Button variant="outline" size="sm" onClick={() => setShowPhotos(true)}>
                <Camera size={14} /> Fotos
              </Button>
            )}
            {canEdit && (
              <>
                <Link to={`/tesoro/sources/${id}/lemas/new`}>
                  <Button variant="secondary" size="sm">
                    <Plus size={14} /> Nuevo lema
                  </Button>
                </Link>
                <Link to={`/tesoro/sources/${id}/edit`}>
                  <Button size="sm">
                    <Pencil size={14} /> Editar
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="relative">
        <ScrollText size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filtrar lemas…"
          className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </div>

      {loading && !data && <p className="text-sm text-muted-foreground">Cargando lemas…</p>}

      {data && (
        <>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {data.items.length === 0 ? (
              <div className="p-12 text-center text-sm text-muted-foreground">
                No hay lemas{q ? ' que coincidan con el filtro' : ''}.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {data.items.map((l) => (
                  <li key={l.id}>
                    <Link
                      to={`/tesoro/sources/${id}/lemas/${l.id}`}
                      className="block px-5 py-3 transition hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-serif text-lg font-medium shrink-0">
                          {l.texto}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {l.definiciones} definici{l.definiciones === 1 ? 'ón' : 'ones'}
                        </span>
                        <ChevronRight size={14} className="ml-auto text-muted-foreground shrink-0" />
                      </div>
                      {l.definitionPreview && (
                        <p
                          className="mt-1 line-clamp-1 text-sm text-muted-foreground"
                          dangerouslySetInnerHTML={{ __html: l.definitionPreview }}
                        />
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {pages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Página {currentPage} de {pages} · {data.total} lema{data.total === 1 ? '' : 's'}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage <= 1}
                >
                  <ChevronLeft size={14} /> Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(pages, currentPage + 1))}
                  disabled={currentPage >= pages}
                >
                  Siguiente <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {showDetails && (
        <SourceDetailsModal source={source} onClose={() => setShowDetails(false)} />
      )}
      {showPhotos && (
        <SourcePhotosModal source={source} onClose={() => setShowPhotos(false)} />
      )}
    </div>
  );
}
