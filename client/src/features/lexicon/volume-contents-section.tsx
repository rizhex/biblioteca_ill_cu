import { useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useVolumeContents } from './hooks';
import type { VolumeContent } from './api';

const TYPE_LABELS: Record<string, string> = {
  principal: 'Presentación',
  creditos: 'Créditos',
  guia: 'Guía de uso',
  bibliografia: 'Bibliografía',
  prepichardianos: 'Textos prepichardianos',
};

export function VolumeContentsSection({ slug }: { slug: string }) {
  const { data: contents = [], isLoading } = useVolumeContents(slug);
  const [openType, setOpenType] = useState<string | null>(null);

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
          return (
            <div key={type} className="overflow-hidden rounded-xl border border-border bg-card">
              <button
                onClick={() => setOpenType(open ? null : type)}
                className="flex w-full items-center gap-2 px-5 py-3 text-left transition hover:bg-muted/50"
              >
                {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                <span className="font-serif text-lg font-medium">{label}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {items.length} {items.length === 1 ? 'sección' : 'secciones'}
                </span>
              </button>
              {open && (
                <div className="border-t border-border px-5 py-4 space-y-4">
                  {items.map((c) => (
                    <article key={c.id}>
                      {c.title && (
                        <h3 className="mb-2 font-serif text-base font-semibold">{c.title}</h3>
                      )}
                      <div
                        className="prose prose-sm max-w-none text-sm leading-relaxed text-foreground/85 [&_a]:text-primary [&_a]:underline [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_em]:italic [&_strong]:font-semibold"
                        dangerouslySetInnerHTML={{
                          __html: DOMPurify.sanitize(c.content ?? '', {
                            ALLOWED_TAGS: ['p','i','b','em','strong','a','br','ul','ol','li','h1','h2','h3','h4','blockquote','span','sup','sub'],
                            ALLOWED_ATTR: ['href','class','style','data-mark','data-entry'],
                          }),
                        }}
                      />
                    </article>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
