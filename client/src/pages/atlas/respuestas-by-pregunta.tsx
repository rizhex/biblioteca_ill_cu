import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { listRespuestas } from '@/features/atlas/api';
import type { LexicoRespuesta } from '@/features/atlas/types';

const PAGE_SIZE = 30;

export function AtlasRespuestasByPreguntaPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const preguntaText = (location.state as any)?.preguntaText ?? null;

  const [items, setItems] = useState<LexicoRespuesta[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    listRespuestas<LexicoRespuesta>('lexico', { preguntaId: id, page, limit: PAGE_SIZE })
      .then((r) => { setTotal(r.total); setItems(r.data); })
      .catch((e) => setError(e?.message ?? 'Error'))
      .finally(() => setLoading(false));
  }, [id, page]);

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/atlas" className="text-sm text-muted-foreground hover:text-foreground">
          ← Atlas
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
          Respuestas de encuesta
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {preguntaText ?? `Pregunta #${id}`} · {total} respuesta{total === 1 ? '' : 's'}
        </p>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {loading && !items.length && (
        <p className="text-sm text-muted-foreground">Cargando respuestas…</p>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {!loading && items.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            Sin respuestas para esta pregunta.
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((r) => (
              <li key={r.idRespuesta} className="flex items-start gap-4 px-4 py-3">
                <div className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                  <MessageSquare size={15} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm">
                    <Link
                      to={`/atlas/informantes/${r.informante_idInformante}`}
                      className="font-medium hover:underline"
                    >
                      {r.informante_nombre || `Informante #${r.informante_idInformante}`}
                    </Link>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {r.respuestaLexico && <div className="font-medium">{r.respuestaLexico}</div>}
                    {r.respuestaOriginal && (
                      <div className="text-sm text-muted-foreground">{r.respuestaOriginal}</div>
                    )}
                    {(r.primeraFonetica || r.segundaFonetica) && (
                      <div className="text-xs text-muted-foreground">
                        {r.primeraFonetica && <em>{r.primeraFonetica}</em>}
                        {r.primeraFonetica && r.segundaFonetica && ' · '}
                        {r.segundaFonetica && <em>{r.segundaFonetica}</em>}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between">
          <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            <ChevronLeft size={14} /> Anterior
          </Button>
          <span className="text-sm text-muted-foreground">Página {page} de {pages}</span>
          <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage((p) => Math.min(pages, p + 1))}>
            Siguiente <ChevronRight size={14} />
          </Button>
        </div>
      )}
    </div>
  );
}
