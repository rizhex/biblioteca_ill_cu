import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getPagina } from '@/features/atlas/api';
import type { PaginaHtml } from '@/features/atlas/types';

export function AtlasPaginaPage() {
  const { codigo } = useParams<{ codigo: string }>();
  const [pagina, setPagina] = useState<PaginaHtml | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!codigo) return;
    setLoading(true);
    setError(null);
    getPagina(codigo)
      .then((r) => {
        if (!r) setError('Página no encontrada');
        else setPagina(r);
      })
      .catch((e) => setError(e?.message ?? 'Error'))
      .finally(() => setLoading(false));
  }, [codigo]);

  if (loading) {
    return <div className="text-sm text-muted-foreground">Cargando página…</div>;
  }

  if (error || !pagina) {
    return (
      <div className="space-y-4">
        <Link to="/atlas" className="text-sm text-muted-foreground hover:text-foreground">
          ← Atlas
        </Link>
        <p className="text-sm text-red-600">{error ?? 'Página no encontrada'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/atlas" className="text-sm text-muted-foreground hover:text-foreground">
          ← Atlas
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
          {pagina.titulo || pagina.codigo}
        </h1>
      </div>

      <article
        className="prose prose-sm max-w-none rounded-xl border border-border bg-card p-6 [&_a]:text-primary [&_b]:font-semibold [&_div]:my-1.5"
        dangerouslySetInnerHTML={{ __html: pagina.contenido ?? '' }}
      />
    </div>
  );
}
