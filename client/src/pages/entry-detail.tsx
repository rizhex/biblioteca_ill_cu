import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight, CornerDownRight, MapPin, Pencil, Plus, Tag, Type } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useEntry, useSource } from '@/features/lexicon/hooks';
import { MarksRenderer } from '@/features/lexicon/marks-renderer';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';

function Chip({
  icon: Icon, label, tone,
}: { icon: typeof Type; label: string; tone: 'gram' | 'sem' | 'geo' | 'edit' | 'sub' }) {
  const tones = {
    gram: 'bg-gram-bg text-gram-fg',
    sem: 'bg-sem-bg text-sem-fg',
    geo: 'bg-geo-bg text-geo-fg',
    edit: 'bg-edit-bg text-edit-fg',
    sub: 'bg-primary/10 text-primary',
  } as const;
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium', tones[tone])}>
      <Icon size={11} /> {label}
    </span>
  );
}

export function EntryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: entry, isLoading } = useEntry(id);
  const { data: source } = useSource(entry?.sourceId);
  const user = useAuthStore((s) => s.user);

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!entry) return <p className="text-sm text-destructive">Entrada no encontrada.</p>;

  const canEdit = user && source && (user.role === 'admin' || source.assignedEditorId === user.id);

  return (
    <div className="space-y-8 animate-fade-in">
      {source && (
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link to={`/tesoro/sources/${source.id}`} className="hover:text-foreground">
            ← {source.title ?? source.fileName}
          </Link>
          {entry.parentHeadword && entry.parentId && (
            <>
              <span>/</span>
              <Link to={`/tesoro/entries/${entry.parentId}`} className="hover:text-foreground">
                {entry.parentHeadword}
              </Link>
            </>
          )}
        </nav>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          {entry.parentId && (
            <Chip icon={CornerDownRight} label="Sub-entrada" tone="sub" />
          )}
          <h1 className="font-serif text-4xl font-semibold tracking-tight">
            {entry.headwords.map((h) => h.displayForm).join(', ') || <em className="text-muted-foreground">—</em>}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {entry.externalId && (
              <span className="font-mono text-xs text-muted-foreground">{entry.externalId}</span>
            )}
            {entry.manuallyEdited && <Chip icon={Pencil} label="editada" tone="edit" />}
          </div>
          {entry.infoText && (
            <p className="max-w-2xl text-sm text-muted-foreground">{entry.infoText}</p>
          )}
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Link to={`/tesoro/sources/${entry.sourceId}/entries/new?parentId=${entry.id}`}>
              <Button variant="secondary" size="sm">
                <Plus size={14} /> Sub-entrada
              </Button>
            </Link>
            <Link to={`/tesoro/entries/${entry.id}/edit`}>
              <Button size="sm">
                <Pencil size={14} /> Editar
              </Button>
            </Link>
          </div>
        )}
      </div>

      <div className="space-y-6">
        {entry.senses.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Esta entrada aún no tiene acepciones.
          </div>
        )}
        {entry.senses.map((sense) => (
          <article key={sense.id} className="space-y-3 rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="grid size-6 place-items-center rounded-full bg-muted text-[11px]">
                {sense.senseNumber}
              </span>
              Acepción
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {sense.grammaticalCategory && <Chip icon={Type} label={sense.grammaticalCategory} tone="gram" />}
              {sense.semanticCategory && <Chip icon={Tag} label={sense.semanticCategory} tone="sem" />}
              {sense.geographicUsage && <Chip icon={MapPin} label={sense.geographicUsage} tone="geo" />}
              {sense.usageNotes && (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                  {sense.usageNotes}
                </span>
              )}
            </div>
            {sense.definitionHtml ? (
              <MarksRenderer html={sense.definitionHtml} />
            ) : sense.definitionText ? (
              <p className="font-serif text-lg leading-relaxed">{sense.definitionText}</p>
            ) : null}
            {sense.etymology && (
              <p className="text-sm italic text-muted-foreground">Etim.: {sense.etymology}</p>
            )}
            {sense.crossReferences.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium text-muted-foreground">Ver también:</span>
                {sense.crossReferences.map((ref) =>
                  ref.targetEntryId ? (
                    <Link
                      key={ref.id}
                      to={`/tesoro/entries/${ref.targetEntryId}`}
                      className="inline-flex items-center gap-1 rounded-full bg-ref-bg px-2.5 py-1 text-xs font-medium text-ref-fg transition hover:brightness-95"
                      title={`Ir a "${ref.text}"`}
                    >
                      {ref.text} <ArrowUpRight size={11} />
                    </Link>
                  ) : (
                    <span
                      key={ref.id}
                      className="inline-flex items-center gap-1 rounded-full bg-ref-bg px-2.5 py-1 text-xs font-medium text-ref-fg"
                      title="Remisión sin resolver"
                    >
                      {ref.text}
                    </span>
                  ),
                )}
              </div>
            )}
          </article>
        ))}
      </div>

      {entry.children.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold">
            Sub-entradas <span className="text-sm font-normal text-muted-foreground">({entry.children.length})</span>
          </h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {entry.children.map((child) => (
              <li key={child.id}>
                <Link
                  to={`/tesoro/entries/${child.id}`}
                  className="flex items-center justify-between px-5 py-3 text-sm transition hover:bg-muted/50"
                >
                  <span className="font-serif">{child.displayForm}</span>
                  <span className="flex items-center gap-3 text-xs text-muted-foreground">
                    {child.senseCount} {child.senseCount === 1 ? 'acepción' : 'acepciones'}
                    <ArrowUpRight size={14} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
