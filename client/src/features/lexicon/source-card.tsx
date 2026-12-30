import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Camera } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useAuthStore } from '@/stores/auth.store';
import { SourcePhotosModal } from './source-photos-modal';
import { ImageLightbox } from './image-lightbox';
import type { SourceListItem } from './types';
import { getPublishingCentury } from './century-filter';

export function CoverPhoto({
  coverFilename,
  width = 72,
  height = 96,
  className = '',
  clickable = true,
}: {
  coverFilename: string | null;
  width?: number;
  height?: number;
  className?: string;
  clickable?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [lightbox, setLightbox] = useState(false);

  if (!coverFilename || failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-md bg-muted ${className}`}
        style={{ width, height }}
      >
        <BookOpen size={20} className="text-muted-foreground" />
      </div>
    );
  }

  const src = `/api/lexicon/source-photos/${coverFilename}/raw`;

  return (
    <>
      <img
        src={src}
        onError={() => setFailed(true)}
        onClick={
          clickable
            ? (e) => {
                e.preventDefault();
                e.stopPropagation();
                setLightbox(true);
              }
            : undefined
        }
        alt=""
        className={`rounded-md object-cover ${clickable ? 'cursor-zoom-in' : ''} ${className}`}
        style={{ width, height }}
      />
      {lightbox && <ImageLightbox src={src} onClose={() => setLightbox(false)} />}
    </>
  );
}

export function AuthorPhoto({
  authorPhotoFilename,
  width = 72,
  height = 96,
  className = '',
  clickable = true,
}: {
  authorPhotoFilename?: string | null;
  width?: number;
  height?: number;
  className?: string;
  clickable?: boolean;
}) {
  const [lightbox, setLightbox] = useState(false);

  if (!authorPhotoFilename) {
    return (
      <div
        className={`flex items-center justify-center rounded-md bg-muted ${className}`}
        style={{ width, height }}
      >
        <BookOpen size={20} className="text-muted-foreground" />
      </div>
    );
  }

  const src = `/api/lexicon/source-photos/${authorPhotoFilename}/raw`;

  return (
    <>
      <img
        src={src}
        onClick={
          clickable
            ? (e) => {
                e.preventDefault();
                e.stopPropagation();
                setLightbox(true);
              }
            : undefined
        }
        alt=""
        className={`rounded-md object-cover ${clickable ? 'cursor-zoom-in' : ''} ${className}`}
        style={{ width, height }}
      />
      {lightbox && <ImageLightbox src={src} onClose={() => setLightbox(false)} />}
    </>
  );
}

export function SourceCard({ source, to }: { source: SourceListItem; to?: string }) {
  const user = useAuthStore((s) => s.user);
  const canEditPhotos = user?.role === 'admin';
  const [showPhotos, setShowPhotos] = useState(false);

  const href = to ?? `/tesoro/sources/${source.id}`;

  return (
    <>
      <Link
        to={href}
        className="group relative flex gap-4 rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-md"
      >
        <div className="shrink-0">
          <CoverPhoto coverFilename={source.coverFilename ?? null} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div
                className="font-serif text-lg font-semibold italic leading-snug group-hover:text-primary line-clamp-2"
                dangerouslySetInnerHTML={{ __html: source.title ?? source.fileName ?? 'Diccionario sin título' }}
              />
              {source.authorName && (
                <div className="mt-1 text-sm text-muted-foreground line-clamp-2">
                  {source.authorName}
                </div>
              )}
            </div>
            {(() => {
              const century = getPublishingCentury(source.publishingDate);
              const origCentury = source.originalDateCent;
              const centuryDiffers = origCentury && century && origCentury !== century;
              if (source.publishingDate) {
                return (
                  <div className="shrink-0 rounded-md border border-primary/30 bg-primary/5 px-2.5 py-1 text-center" title="Año de publicación">
                    <div className="font-serif text-xl font-semibold leading-none text-primary">
                      {source.publishingDate}
                    </div>
                    {century && (
                      <div className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        s. {century}
                      </div>
                    )}
                    {centuryDiffers && (
                      <div className="text-[10px] text-muted-foreground/80" title="Siglo del original">
                        orig. s.{origCentury}
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <div className="shrink-0 rounded-md border border-border bg-muted/40 px-2.5 py-1 text-center" title="Sin fecha de publicación">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    sin fecha
                  </div>
                </div>
              );
            })()}
          </div>
          {(source.publishingPlace || source.dictEdition) && (
            <div className="mt-1 text-xs text-muted-foreground">
              {[source.publishingPlace, source.dictEdition].filter(Boolean).join(' · ')}
            </div>
          )}
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <span><strong className="font-serif text-sm font-semibold text-foreground">{source.entryCount}</strong> entradas</span>
            <span><strong className="font-serif text-sm font-semibold text-foreground">{source.headwordCount}</strong> lemas</span>
            <span><strong className="font-serif text-sm font-semibold text-foreground">{source.senseCount}</strong> acepciones</span>
          </div>
        </div>

        {canEditPhotos && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowPhotos(true);
            }}
            className="absolute top-2 right-2 rounded-md border border-border bg-background/90 p-1.5 opacity-0 transition group-hover:opacity-100 hover:bg-background"
            title="Cambiar fotos"
          >
            <Camera size={14} />
          </button>
        )}
      </Link>

      {showPhotos && createPortal(
        <SourcePhotosModal source={source} onClose={() => setShowPhotos(false)} />,
        document.body,
      )}
    </>
  );
}
