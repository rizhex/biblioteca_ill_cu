import { Link } from 'react-router-dom';
import { LibraryBig } from 'lucide-react';
import { useSources, useMyAssignments } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';
import { SourceCard } from '@/features/lexicon/source-card';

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
          <SourceCard key={s.id} source={s} />
        ))}
      </div>
    </div>
  );
}
