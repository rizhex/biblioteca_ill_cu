import { useEffect } from 'react';
import DOMPurify from 'dompurify';
import { X } from 'lucide-react';
import type { SourceDetail } from './types';
import { AuthorPhoto, CoverPhoto } from './source-card';

interface Props {
  source: SourceDetail;
  onClose: () => void;
}

function DetailItem({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 break-words text-sm">{value}</dd>
    </div>
  );
}

export function SourceDetailsModal({ source, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-xl border border-border bg-card shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-6 py-4">
          <h2 className="font-serif text-2xl font-semibold">Detalles del diccionario</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            title="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="flex items-start gap-4">
            <div className="shrink-0">
              <CoverPhoto coverFilename={source.coverFilename} width={80} height={108} />
            </div>
            <div className="min-w-0 flex-1">
              <h3
                className="font-serif text-xl font-semibold italic"
                dangerouslySetInnerHTML={{ __html: source.title ?? source.fileName ?? '—' }}
              />
              {source.fullTitle && (
                <p className="mt-1 text-sm text-muted-foreground">{source.fullTitle}</p>
              )}
            </div>
          </div>

          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {source.authorName && (
              <div className="flex items-center gap-3 sm:col-span-2">
                <AuthorPhoto authorPhotoFilename={source.authorPhotoFilename} width={56} height={72} />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Autor</dt>
                  <dd className="mt-0.5 text-sm">{source.authorName}</dd>
                </div>
              </div>
            )}
            <DetailItem label="Siglo / fecha original" value={source.originalDateCent} />
            <DetailItem label="Lugar de publicación" value={source.publishingPlace} />
            <DetailItem label="Editorial" value={source.publisher} />
            <DetailItem label="Año de publicación" value={source.publishingDate} />
            <DetailItem label="Edición" value={source.dictEdition} />
            <DetailItem label="Proyecto" value={source.projectName} />
            <DetailItem label="Archivo" value={source.fileName} />
            <DetailItem label="ID externo" value={source.externalId} />
            {source.dictSrcUrl && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">URL fuente</dt>
                <dd className="mt-0.5 break-all text-sm">
                  <a href={source.dictSrcUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                    {source.dictSrcUrl}
                  </a>
                </dd>
              </div>
            )}
            {source.transcriptionAuthor && (
              <DetailItem
                label="Transcripción"
                value={`${source.transcriptionAuthor}${source.transcriptionDate ? ` · ${source.transcriptionDate}` : ''}`}
              />
            )}
            {source.revisionAuthor && (
              <DetailItem
                label="Revisión"
                value={`${source.revisionAuthor}${source.revisionDate ? ` · ${source.revisionDate}` : ''}`}
              />
            )}
          </dl>

          {source.remarks && (
            <div>
              <div className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">Notas</div>
              <div
                className="prose prose-sm max-w-none text-sm leading-relaxed [&_a]:text-primary [&_a]:underline [&_p]:mb-2"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(source.remarks) }}
              />
            </div>
          )}

          {source.description && (
            <div>
              <div className="mb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">Descripción</div>
              <p className="text-sm">{source.description}</p>
            </div>
          )}

          <div className="grid grid-cols-3 gap-2 border-t border-border pt-4 text-center">
            <div>
              <div className="font-serif text-2xl font-semibold">{source.entryCount}</div>
              <div className="text-xs text-muted-foreground">entradas</div>
            </div>
            <div>
              <div className="font-serif text-2xl font-semibold">{source.headwordCount}</div>
              <div className="text-xs text-muted-foreground">lemas</div>
            </div>
            <div>
              <div className="font-serif text-2xl font-semibold">{source.senseCount}</div>
              <div className="text-xs text-muted-foreground">acepciones</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
