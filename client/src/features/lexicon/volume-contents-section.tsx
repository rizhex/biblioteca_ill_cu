import { useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { ChevronDown, ChevronRight, EyeOff, Pencil, Save, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/auth.store';
import {
  useVolumeContents,
  useVolumeContentsAdmin,
  useUpdateVolumeContent,
} from './hooks';
import type { VolumeContent } from './api';

const TYPE_LABELS: Record<string, string> = {
  principal: 'Presentación',
  creditos: 'Créditos',
  guia: 'Guía de uso',
  bibliografia: 'Bibliografía',
  prepichardianos: 'Textos prepichardianos',
};

const SANITIZE_CONFIG = {
  ALLOWED_TAGS: ['p','i','b','em','strong','a','br','ul','ol','li','h1','h2','h3','h4','blockquote','span','sup','sub'],
  ALLOWED_ATTR: ['href','class','style','data-mark','data-entry'],
};

function ContentEditor({
  content, slug, onCancel,
}: {
  content: VolumeContent;
  slug: string;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(content.title ?? '');
  const [html, setHtml] = useState(content.content ?? '');
  const [visible, setVisible] = useState(content.visible ?? true);
  const update = useUpdateVolumeContent(slug);

  async function handleSave() {
    try {
      await update.mutateAsync({
        contentId: content.id,
        patch: {
          title: title.trim() ? title : null,
          content: html,
          visible,
        },
      });
      toast.success('Contenido actualizado');
      onCancel();
    } catch (e: any) {
      toast.error(e?.message ?? 'No se pudo guardar');
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Título (opcional)
        </label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Sin título"
          className="w-full rounded-md border border-border bg-background px-3 py-2 font-serif text-base outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Contenido (HTML)
        </label>
        <textarea
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          rows={14}
          spellCheck={false}
          className="w-full rounded-md border border-border bg-background p-3 font-mono text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </div>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input
          type="checkbox"
          checked={visible}
          onChange={(e) => setVisible(e.target.checked)}
        />
        Visible al público
      </label>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={handleSave} disabled={update.isPending}>
          <Save size={14} /> {update.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
        <Button variant="outline" size="sm" onClick={onCancel} disabled={update.isPending}>
          <X size={14} /> Cancelar
        </Button>
      </div>
    </div>
  );
}

export function VolumeContentsSection({ slug }: { slug: string }) {
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === 'admin' || user?.role === 'editor';

  const pubQuery = useVolumeContents(slug, !canEdit);
  const adminQuery = useVolumeContentsAdmin(slug, canEdit);

  const contents = canEdit ? (adminQuery.data ?? []) : (pubQuery.data ?? []);
  const isLoading = canEdit ? adminQuery.isLoading : pubQuery.isLoading;

  const [openType, setOpenType] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const map = new Map<string, VolumeContent[]>();
    for (const c of contents) {
      const arr = map.get(c.type) ?? [];
      arr.push(c);
      map.set(c.type, arr);
    }
    return Array.from(map.entries());
  }, [contents]);

  if (isLoading || contents.length === 0) return null;

  return (
    <section className="space-y-3">
      <h2 className="font-serif text-2xl font-semibold">Acerca del volumen</h2>
      <div className="space-y-2">
        {grouped.map(([type, items]) => {
          const open = openType === type;
          const label = TYPE_LABELS[type] ?? type;
          const hiddenCount = items.filter((i) => i.visible === false).length;
          return (
            <div key={type} className="overflow-hidden rounded-xl border border-border bg-card">
              <button
                onClick={() => setOpenType(open ? null : type)}
                className="flex w-full items-center gap-2 px-5 py-3 text-left transition hover:bg-muted/50"
              >
                {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                <span className="font-serif text-lg font-medium">{label}</span>
                {hiddenCount > 0 && (
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {hiddenCount} oculto{hiddenCount === 1 ? '' : 's'}
                  </span>
                )}
                <span className="ml-auto text-xs text-muted-foreground">
                  {items.length} {items.length === 1 ? 'sección' : 'secciones'}
                </span>
              </button>
              {open && (
                <div className="border-t border-border px-5 py-4 space-y-4">
                  {items.map((c) => {
                    const isEditing = editingId === c.id;
                    const isHidden = c.visible === false;
                    return (
                      <article key={c.id} className={isHidden ? 'opacity-60' : ''}>
                        {isEditing ? (
                          <ContentEditor
                            content={c}
                            slug={slug}
                            onCancel={() => setEditingId(null)}
                          />
                        ) : (
                          <>
                            <div className="mb-2 flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                {c.title && (
                                  <h3 className="font-serif text-base font-semibold">{c.title}</h3>
                                )}
                                {isHidden && (
                                  <div className="mt-1 inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                    <EyeOff size={10} /> Oculto
                                  </div>
                                )}
                              </div>
                              {canEdit && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setEditingId(c.id)}
                                  className="shrink-0"
                                >
                                  <Pencil size={12} /> Editar
                                </Button>
                              )}
                            </div>
                            <div
                              className="prose prose-sm max-w-none text-sm leading-relaxed text-foreground/85 [&_a]:text-primary [&_a]:underline [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_em]:italic [&_strong]:font-semibold"
                              dangerouslySetInnerHTML={{
                                __html: DOMPurify.sanitize(c.content ?? '', SANITIZE_CONFIG),
                              }}
                            />
                          </>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
