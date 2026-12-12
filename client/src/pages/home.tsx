import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, LibraryBig, Sparkles, Type } from 'lucide-react';
import { useSources } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';

function Stat({ label, value, icon: Icon }: { label: string; value: number | string; icon: typeof BookOpen }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
        <Icon size={16} />
      </div>
      <div className="mt-2 font-serif text-3xl font-semibold">{value}</div>
    </div>
  );
}

export function HomePage() {
  const { data: sources = [], isLoading } = useSources();
  const user = useAuthStore((s) => s.user);

  const totalEntries = sources.reduce((acc, s) => acc + s.entryCount, 0);
  const totalSenses = sources.reduce((acc, s) => acc + s.senseCount, 0);

  return (
    <div className="space-y-12 animate-fade-in">
      <section className="space-y-4 pt-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles size={12} />
          Tesoro Lexicográfico de Cuba
        </div>
        <h1 className="font-serif text-4xl font-semibold tracking-tight md:text-5xl">
          Un diccionario vivo, abierto y editable.
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Consulta, edita y exporta el léxico cubano en formato XDXF. Compatible con TLEAM.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/tesoro/sources"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
          >
            Explorar diccionarios
            <ArrowRight size={16} />
          </Link>
          {!user && (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-5 py-2.5 text-sm font-medium transition hover:bg-muted"
            >
              Iniciar sesión
            </Link>
          )}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Stat label="Diccionarios" value={isLoading ? '…' : sources.length} icon={LibraryBig} />
        <Stat label="Entradas" value={isLoading ? '…' : totalEntries} icon={BookOpen} />
        <Stat label="Acepciones" value={isLoading ? '…' : totalSenses} icon={Type} />
      </section>

      {sources.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-2xl font-semibold">Diccionarios disponibles</h2>
            <Link to="/tesoro/sources" className="text-sm font-medium text-primary hover:underline">
              Ver todos →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {sources.slice(0, 4).map((s) => (
              <Link
                key={s.id}
                to={`/tesoro/sources/${s.id}`}
                className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-md"
              >
                <div className="font-serif text-xl font-semibold group-hover:text-primary">
                  {s.title ?? s.fileName ?? 'Diccionario sin título'}
                </div>
                {s.fullTitle && (
                  <div className="mt-1 text-sm text-muted-foreground line-clamp-2">
                    {s.fullTitle}
                  </div>
                )}
                <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{s.entryCount} entradas</span>
                  <span>·</span>
                  <span>{s.senseCount} acepciones</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
