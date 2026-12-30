import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, CornerDownRight, Download, FileText,
  Camera, Info, Pencil, Plus, ScrollText,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useEntries, useExportSource, useSource } from '@/features/lexicon/hooks';
import { Vol1SourceDetailView } from '@/pages/vol1-source-detail';
import { useAuthStore } from '@/stores/auth.store';
import { toast } from 'sonner';
import { apiBlob, triggerDownload } from '@/lib/api';
import { CoverPhoto } from '@/features/lexicon/source-card';
import { getPublishingCentury } from '@/features/lexicon/century-filter';
import { SourceDetailsModal } from '@/features/lexicon/source-details-modal';
import { SourcePhotosModal } from '@/features/lexicon/source-photos-modal';

export function SourceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page') ?? '1');
  const q = params.get('q') ?? '';
  const user = useAuthStore((s) => s.user);

  const { data: source, isLoading: loadingSource } = useSource(id);
  const { data: entries, isLoading: loadingEntries } = useEntries(id, {
    page, limit: 50, q: q || undefined,
  });
  const exp = useExportSource();

  const [pdfLoading, setPdfLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showPhotos, setShowPhotos] = useState(false);
  async function downloadPdf() {
    setPdfLoading(true);
    try {
      const { blob, filename } = await apiBlob(`/lexicon/sources/${id}/export.pdf`);
      triggerDownload(blob, filename ?? `diccionario-${(id ?? 'export').slice(0, 8)}.pdf`);
    } catch {
      toast.error('No se pudo generar el PDF');
    } finally {
      setPdfLoading(false);
    }
  }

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

  if (loadingSource) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!source) return <p className="text-sm text-destructive">Diccionario no encontrado.</p>;
  if ((source as any).volumeSlug === 'volumen-1') {
    return <Vol1SourceDetailView source={source} />;
  }

  const canEdit = user && (user.role === 'admin' || source.assignedEditorId === user.id);

  return (
    <div className="space-y-6 animate-fade-in">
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
              <h1 className="font-serif text-3xl font-semibold tracking-tight">
                {source.title ?? source.fileName}
              </h1>
              {source.fullTitle && (
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{source.fullTitle}</p>
              )}
              {(source.publishingDate || source.publishingPlace || source.dictEdition) && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                  {source.publishingDate && (
                    <span className="inline-flex items-center rounded-md border border-primary/30 bg-primary/5 px-2 py-0.5 font-serif text-base font-semibold text-primary">
                      {source.publishingDate}
                      {(() => {
                        const c = getPublishingCentury(source.publishingDate);
                        return c ? <span className="ml-1.5 text-xs font-normal text-muted-foreground">s. {c}</span> : null;
                      })()}
                    </span>
                  )}
                  {source.publishingPlace && (
                    <span className="text-muted-foreground">{source.publishingPlace}</span>
                  )}
                  {source.dictEdition && (
                    <span className="text-muted-foreground">· {source.dictEdition}</span>
                  )}
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                <span>{source.entryCount} entradas</span>
                <span>·</span>
                <span>{source.headwordCount} lemas</span>
                <span>·</span>
                <span>{source.senseCount} acepciones</span>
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
            <Button variant="outline" size="sm" onClick={() => exp.mutate(id!)} disabled={exp.isPending}>
              <Download size={14} /> Exportar
            </Button>
            <Button variant="outline" size="sm" onClick={downloadPdf} disabled={pdfLoading}>
              <FileText size={14} /> {pdfLoading ? 'Generando…' : 'PDF'}
            </Button>
            {canEdit && (
              <>
                <Link to={`/tesoro/sources/${id}/entries/new`}>
                  <Button variant="secondary" size="sm">
                    <Plus size={14} /> Nueva entrada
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
          placeholder="Filtrar entradas por lema…"
          className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </div>

      {q && (
        <p className="text-xs text-muted-foreground">
          Buscando en <strong>todas las entradas</strong> (incluyendo sub-entradas).
          Las sub-entradas se marcan con un badge.
        </p>
      )}

      {loadingEntries && <p className="text-sm text-muted-foreground">Cargando entradas…</p>}

      {entries && (
        <>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {entries.data.length === 0 ? (
              <div className="p-12 text-center text-sm text-muted-foreground">
                No hay entradas{q ? ' que coincidan con el filtro' : ''}.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {entries.data.map((e) => (
                  <li key={e.id}>
                    <Link
                      to={`/tesoro/entries/${e.id}`}
                      className="block px-5 py-3 transition hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-serif text-lg font-medium shrink-0">
                          {e.headwords.join(', ') || <em className="text-muted-foreground">—</em>}
                        </span>

                        {e.parentId && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                            <CornerDownRight size={10} />
                            sub-entrada
                          </span>
                        )}

                        <span className="text-xs text-muted-foreground">
                          {e.senseCount} {e.senseCount === 1 ? 'acepción' : 'acepciones'}
                        </span>

                        {e.manuallyEdited && (
                          <span className="rounded-full bg-edit-bg px-2 py-0.5 text-[10px] font-medium text-edit-fg">
                            editada
                          </span>
                        )}

                        {e.childrenCount > 0 && (
                          <span className="rounded-full bg-primary/5 px-2 py-0.5 text-[10px] font-medium text-primary">
                            {e.childrenCount} sub-entrada{e.childrenCount === 1 ? '' : 's'}
                          </span>
                        )}

                        <ChevronRight size={14} className="ml-auto text-muted-foreground shrink-0" />
                      </div>

                      {e.definitionPreview && (
                        <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">
                          {e.definitionPreview}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {entries.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Página {entries.page} de {entries.totalPages} · {entries.total} entradas
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.max(1, entries.page - 1))}
                  disabled={entries.page <= 1}
                >
                  <ChevronLeft size={14} /> Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(entries.totalPages, entries.page + 1))}
                  disabled={entries.page >= entries.totalPages}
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
