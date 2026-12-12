import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Eye, EyeOff, Loader2, Trash2 } from 'lucide-react';
import { Button, Card, Select } from '@/components/ui/primitives';
import {
  useAssignEditor, useDeleteSource, useSetPublished, useSources, useUnassignEditor,
} from '@/features/lexicon/hooks';
import { useUsers } from '@/features/auth/hooks';

export function SourcesTab() {
  const { data: sources = [], isLoading } = useSources();
  const { data: users = [] } = useUsers();
  const editors = users.filter((u) => u.role === 'editor' && u.isActive);

  const assign = useAssignEditor();
  const unassign = useUnassignEditor();
  const del = useDeleteSource();
  const setPub = useSetPublished();

  const [confirmId, setConfirmId] = useState<string | null>(null);

  return (
    <Card>
      <h2 className="font-serif text-xl font-semibold">Diccionarios y editores</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Cada diccionario puede tener un editor asignado exclusivo.
        Los diccionarios en estado <strong>Borrador</strong> solo son visibles para editores y administradores.
      </p>

      {isLoading ? (
        <p className="mt-3 text-sm text-muted-foreground">Cargando…</p>
      ) : sources.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Aún no hay diccionarios.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {sources.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 py-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/tesoro/sources/${s.id}`}
                    className="inline-flex items-center gap-1 font-medium hover:text-primary"
                  >
                    {s.title ?? s.fileName ?? 'Diccionario'}
                    <ExternalLink size={12} />
                  </Link>
                  {s.isPublished === false && (
                    <span className="rounded-full bg-edit-bg px-2 py-0.5 text-[10px] font-medium text-edit-fg">
                      Borrador
                    </span>
                  )}
                </div>
                <div className="text-xs text-muted-foreground">
                  {s.entryCount} entradas · {s.senseCount} acepciones
                </div>
              </div>

              <div className="w-64">
                <Select
                  value={s.assignedEditorId ?? ''}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (!v) unassign.mutate(s.id);
                    else assign.mutate({ sourceId: s.id, userId: v });
                  }}
                  disabled={assign.isPending || unassign.isPending}
                >
                  <option value="">— Sin editor —</option>
                  {editors.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.email}
                    </option>
                  ))}
                </Select>
              </div>

              <Button
                size="sm"
                variant={s.isPublished ? 'outline' : 'primary'}
                onClick={() => setPub.mutate({ id: s.id, isPublished: !s.isPublished })}
                disabled={setPub.isPending}
                title={
                  s.isPublished
                    ? 'Publicado — clic para ocultar a invitados'
                    : 'Borrador — clic para publicar y hacer visible a invitados'
                }
              >
                {setPub.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : s.isPublished ? (
                  <EyeOff size={14} />
                ) : (
                  <Eye size={14} />
                )}
                <span className="ml-1 hidden sm:inline">
                  {s.isPublished ? 'Ocultar' : 'Publicar'}
                </span>
              </Button>

              {confirmId === s.id ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="danger" onClick={() => del.mutate(s.id)} disabled={del.isPending}>
                    {del.isPending && <Loader2 size={14} className="animate-spin" />}
                    Confirmar
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmId(null)}>
                    Cancelar
                  </Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setConfirmId(s.id)} title="Borrar diccionario">
                  <Trash2 size={14} />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
