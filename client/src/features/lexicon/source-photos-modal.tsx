import { useEffect, useRef, useState } from 'react';
import { X, Upload, Image as ImageIcon, Check, ZoomIn } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/primitives';
import {
  useSourcePhotos,
  useUploadSourcePhoto,
  useAssignSourcePhoto,
  useRemoveSourcePhoto,
} from './hooks';
import { ImageLightbox } from './image-lightbox';
import type { SourceListItem } from './types';

interface Props {
  source: SourceListItem;
  onClose: () => void;
}

export function SourcePhotosModal({ source, onClose }: Props) {
  const [tab, setTab] = useState<'cover' | 'author'>('cover');
  const [coverFilename, setCoverFilename] = useState<string | null>(source.coverFilename);
  const [authorFilename, setAuthorFilename] = useState<string | null>(source.authorPhotoFilename);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const bank = useSourcePhotos();
  const uploadMut = useUploadSourcePhoto();
  const assignMut = useAssignSourcePhoto();
  const removeMut = useRemoveSourcePhoto();

  const current = tab === 'cover' ? coverFilename : authorFilename;
  const setCurrent = (f: string | null) => {
    if (tab === 'cover') setCoverFilename(f);
    else setAuthorFilename(f);
  };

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

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const r = await uploadMut.mutateAsync({ sourceId: source.id, kind: tab, file });
      setCurrent(r.filename);
      toast.success('Foto subida');
    } catch (err: any) {
      toast.error(err?.message ?? 'Error subiendo foto');
    }
  }

  async function handleAssign(filename: string) {
    try {
      const r = await assignMut.mutateAsync({ sourceId: source.id, kind: tab, filename });
      setCurrent(r.filename);
      toast.success('Foto asignada');
    } catch (err: any) {
      toast.error(err?.message ?? 'Error asignando foto');
    }
  }

  async function handleRemove() {
    try {
      await removeMut.mutateAsync({ sourceId: source.id, kind: tab });
      setCurrent(null);
      toast.success('Foto quitada');
    } catch (err: any) {
      toast.error(err?.message ?? 'Error quitando foto');
    }
  }

  const displayTitle = (source.title ?? source.fileName ?? source.id.slice(0, 8))
    .replace(/<[^>]+>/g, '');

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
          <h2 className="font-serif text-xl font-semibold">
            Fotos: <span className="font-normal italic">{displayTitle}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            title="Cerrar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="border-b border-border px-6">
          <div className="flex gap-1">
            {(['cover', 'author'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={
                  'inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition ' +
                  (tab === t
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground')
                }
              >
                {t === 'cover' ? 'Portada' : 'Foto del autor'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-6 p-6">
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex h-40 w-32 items-center justify-center overflow-hidden rounded-md border border-border bg-muted">
              {current ? (
                <img src={`/api/lexicon/source-photos/${current}/raw`} alt="Foto actual" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon size={32} className="text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <div className="text-sm font-medium">Foto actual</div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploadMut.isPending}
                >
                  <Upload size={14} /> {uploadMut.isPending ? 'Subiendo…' : 'Subir nueva'}
                </Button>
                {current && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRemove}
                    disabled={removeMut.isPending}
                  >
                    <X size={14} /> {removeMut.isPending ? 'Quitando…' : 'Quitar foto'}
                  </Button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleUpload}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                JPG, PNG o WebP. Máximo 5 MB. La foto se guarda en el banco y no se borra al cambiarla.
              </p>
            </div>
          </div>

          <div>
            <div className="mb-2 text-sm font-medium">Elegir del banco</div>
            {bank.isLoading && <p className="text-sm text-muted-foreground">Cargando banco…</p>}
            {bank.data && bank.data.length === 0 && (
              <p className="text-sm text-muted-foreground">El banco está vacío.</p>
            )}
            {bank.data && bank.data.length > 0 && (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                {bank.data.map((filename) => {
                  const isSelected = current === filename;
                  return (
                    <div
                      key={filename}
                      className="group relative aspect-[3/4] overflow-hidden rounded-md border border-border bg-muted transition hover:border-primary/60"
                    >
                      <button
                        type="button"
                        onClick={() => handleAssign(filename)}
                        disabled={assignMut.isPending || isSelected}
                        className="block h-full w-full"
                        title={`Asignar ${filename}`}
                      >
                        <img
                          src={`/api/lexicon/source-photos/${filename}/raw`}
                          alt={filename}
                          className="h-full w-full object-cover"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightbox(filename);
                        }}
                        className="absolute top-1 left-1 z-10 rounded-md bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100 hover:bg-black/80"
                        title="Ver en grande"
                      >
                        <ZoomIn size={12} />
                      </button>
                      {isSelected && (
                        <div className="pointer-events-none absolute top-1 right-1 z-10 rounded-full bg-primary p-0.5 text-primary-foreground">
                          <Check size={10} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {lightbox && (
        <ImageLightbox
          src={`/api/lexicon/source-photos/${lightbox}/raw`}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
