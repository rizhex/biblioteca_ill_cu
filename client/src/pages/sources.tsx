import { Link } from 'react-router-dom';
import { LibraryBig } from 'lucide-react';
import { useSources, useMyAssignments } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';

interface Props {
  mine?: boolean;
}

export function SourcesPage({ mine = false }: Props) {
  const user = useAuthStore((s) => s.user);
  const allQuery = useSources();
  const mineQuery = useMyAssignments();

  const query = mine ? mineQuery : allQuery;
  const { data: sources = [], isLoading, error } = query;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">
          {mine ? 'Mis diccionarios' : 'Diccionarios'}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {mine
            ? 'Diccionarios que tienes asignados para editar.'
            : 'Todos los diccionarios del tesoro lexicográfico.'}
        </p>
      </div>

      {isLoading && <div className="text-sm text-muted-foreground">Cargando…</div>}

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {(error as { message?: string }).message ?? 'Error al cargar diccionarios'}
        </div>
      )}

      {!isLoading && sources.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <LibraryBig className="mx-auto mb-3 text-muted-foreground" size={32} />
          <p className="text-sm text-muted-foreground">
            {mine
              ? 'Aún no tienes diccionarios asignados.'
              : 'No hay diccionarios importados todavía.'}
          </p>
          {user?.role === 'admin' && !mine && (
            <Link
              to="/tesoro/admin"
              className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
            >
              Ir al panel de administración →
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {sources.map((s) => (
          <Link
            key={s.id}
            to={`/tesoro/sources/${s.id}`}
            className="group rounded-xl border border-border bg-card p-6 transition hover:border-primary/40 hover:shadow-md"
          >
            <div className="font-serif text-xl font-semibold group-hover:text-primary">
              {s.title ?? s.fileName ?? 'Diccionario sin título'}
            </div>
            {s.fullTitle && (
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{s.fullTitle}</p>
            )}
            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
              <div>
                <div className="font-serif text-lg font-semibold">{s.entryCount}</div>
                <div className="text-muted-foreground">entradas</div>
              </div>
              <div>
                <div className="font-serif text-lg font-semibold">{s.headwordCount}</div>
                <div className="text-muted-foreground">lemas</div>
              </div>
              <div>
                <div className="font-serif text-lg font-semibold">{s.senseCount}</div>
                <div className="text-muted-foreground">acepciones</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
