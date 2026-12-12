import { useMemo } from 'react';
import DOMPurify from 'dompurify';
import { useMarks } from './hooks';
import type { Mark } from './types';

interface Props {
  html: string;
  className?: string;
}

export function MarksRenderer({ html, className }: Props) {
  const { data: marks = [] } = useMarks();

  const marksByClass = useMemo(() => {
    const map = new Map<string, Mark>();
    for (const m of marks) map.set(m.cssClass, m);
    return map;
  }, [marks]);

  const rendered = useMemo(() => {
    const clean = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['span', 'i', 'b', 'em', 'strong', 'br', 'sup', 'sub'],
      ALLOWED_ATTR: ['class', 'data-mark'],
    });
    const doc = new DOMParser().parseFromString(clean, 'text/html');
    doc.querySelectorAll<HTMLSpanElement>('span[data-mark]').forEach((span) => {
      const cssClass = span.getAttribute('data-mark') || '';
      const mark = marksByClass.get(cssClass);
      if (!mark) return;
      if (mark.styles) {
        mark.styles.split(';').forEach((rule) => {
          const [prop, val] = rule.split(':').map((s) => s.trim());
          if (prop && val) span.style.setProperty(prop, val);
        });
      }
      if (mark.name) span.title = mark.name;
    });
    return doc.body.innerHTML;
  }, [html, marksByClass]);

  return (
    <span
      className={className ?? 'font-serif text-lg leading-relaxed'}
      dangerouslySetInnerHTML={{ __html: rendered }}
    />
  );
}
