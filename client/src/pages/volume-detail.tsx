import { Link, useParams } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { useVolume, useVolumeSources } from '@/features/lexicon/hooks';
import { VolumeContentsSection } from '@/features/lexicon/volume-contents-section';

export function VolumeDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: volume, isLoading } = useVolume(slug);
  const { data: sources = [] } = useVolumeSources(slug);

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!volume) return <p className="text-sm text-destructive">Volumen no encontrado.</p>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/tesoro" className="text-sm text-muted-foreground hover:text-foreground">
          ← Volúmenes
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">{volume.title}</h1>
        {volume.description && (
          <p className="mt-2 max-w-3xl text-muted-foreground">{volume.description}</p>
        )}
        {volume.methodology && (
          <details className="mt-3 rounded-lg border border-border bg-card p-4 text-sm">
            <summary className="cursor-pointer font-medium">Metodología</summary>
            <p className="mt-2 whitespace-pre-line text-muted-foreground">{volume.methodology}</p>
          </details>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {sources.length === 0 && (
          <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground md:col-span-2">
            Este volumen aún no tiene diccionarios.
          </div>
        )}
        {sources.map((s) => (
          <Link
            key={s.id}
            to={`/tesoro/sources/${s.id}`}
            className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-md"
          >
            <div className="flex items-start gap-3">
              <BookOpen size={18} className="mt-1 text-muted-foreground" />
              <div>
                <div className="font-serif text-lg font-semibold group-hover:text-primary">
                  {s.title ?? s.fileName ?? 'Diccionario sin título'}
                </div>
                {s.fullTitle && (
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{s.fullTitle}</p>
                )}
                <div className="mt-2 text-xs text-muted-foreground">
                  {s.entryCount} entradas · {s.senseCount} acepciones
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <VolumeContentsSection slug={volume.slug} />
    </div>
  );
}
