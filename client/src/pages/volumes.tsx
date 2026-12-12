import { Link } from 'react-router-dom';
import { Layers } from 'lucide-react';
import { useVolumes } from '@/features/lexicon/hooks';

export function VolumesPage() {
  const { data: volumes = [], isLoading } = useVolumes();
  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Tesoro Lexicográfico</h1>
        <p className="mt-1 text-muted-foreground">
          Explora los volúmenes que componen el tesoro.
        </p>
      </div>

      {isLoading && <div className="text-sm text-muted-foreground">Cargando…</div>}

      {!isLoading && volumes.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
          Aún no hay volúmenes.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {volumes.map((v) => (
          <Link
            key={v.id}
            to={`/tesoro/volumes/${v.slug}`}
            className="group rounded-xl border border-border bg-card p-6 transition hover:border-primary/40 hover:shadow-md"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Layers size={14} /> {v.slug}
            </div>
            <h2 className="mt-2 font-serif text-2xl font-semibold group-hover:text-primary">
              {v.title}
            </h2>
            {v.description && (
              <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{v.description}</p>
            )}
            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
              <div>
                <div className="font-serif text-lg font-semibold">{v.sourceCount}</div>
                <div className="text-muted-foreground">diccionarios</div>
              </div>
              <div>
                <div className="font-serif text-lg font-semibold">{v.entryCount}</div>
                <div className="text-muted-foreground">entradas</div>
              </div>
              <div>
                <div className="font-serif text-lg font-semibold">{v.senseCount}</div>
                <div className="text-muted-foreground">acepciones</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
