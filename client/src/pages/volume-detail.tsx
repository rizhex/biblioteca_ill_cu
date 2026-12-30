import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useVolume, useVolumeSources } from '@/features/lexicon/hooks';
import { VolumeContentsSection } from '@/features/lexicon/volume-contents-section';
import { SourceCard } from '@/features/lexicon/source-card';
import {
  CenturyFilter,
  matchesCentury,
  type CenturyValue,
} from '@/features/lexicon/century-filter';

export function VolumeDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [params, setParams] = useSearchParams();
  const siglo = (params.get('siglo') ?? '') as CenturyValue;
  const { data: volume, isLoading } = useVolume(slug);
  const { data: sources = [] } = useVolumeSources(slug);

  const filtered = useMemo(
    () => sources.filter((s) => matchesCentury(s, siglo)),
    [sources, siglo],
  );

  function setSiglo(v: CenturyValue) {
    const p = new URLSearchParams(params);
    if (v) p.set('siglo', v);
    else p.delete('siglo');
    setParams(p, { replace: true });
  }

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

      {sources.length > 0 && (
        <CenturyFilter value={siglo} onChange={setSiglo} sources={sources} />
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {sources.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground md:col-span-2">
            Este volumen aún no tiene diccionarios.
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground md:col-span-2">
            No hay diccionarios del siglo seleccionado en este volumen.
          </div>
        ) : (
          filtered.map((s) => <SourceCard key={s.id} source={s} />)
        )}
      </div>

      <VolumeContentsSection slug={volume.slug} />
    </div>
  );
}
