import { useMemo, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import DOMPurify from 'dompurify';
import { useMarks } from './hooks';
import type { Mark } from './types';

interface Props {
  html: string;
  className?: string;
}

export function MarksRenderer({ html, className }: Props) {
  const { data: marks = [] } = useMarks();
  const navigate = useNavigate();

  const marksByClass = useMemo(() => {
    const map = new Map<string, Mark>();
    for (const m of marks) map.set(m.cssClass, m);
    return map;
  }, [marks]);

  const rendered = useMemo(() => {
    const clean = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['span', 'i', 'b', 'em', 'strong', 'br', 'sup', 'sub', 'a'],
      ALLOWED_ATTR: ['class', 'data-mark', 'data-entry', 'data-entry-link', 'href', 'title'],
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

      const entryId = span.getAttribute('data-entry');
      if (entryId && cssClass === 'fras') {
        const a = doc.createElement('a');
        a.setAttribute('data-entry-link', entryId);
        a.setAttribute('href', `/tesoro/entries/${entryId}`);
        a.className = 'text-primary hover:underline cursor-pointer';
        span.parentNode?.replaceChild(a, span);
        a.appendChild(span);
      }
    });
    return doc.body.innerHTML;
  }, [html, marksByClass]);

  function onClick(e: MouseEvent<HTMLSpanElement>) {
    const target = (e.target as HTMLElement).closest('[data-entry-link]');
    if (!target) return;
    e.preventDefault();
    const id = target.getAttribute('data-entry-link');
    if (id) navigate(`/tesoro/entries/${id}`);
  }

  return (
    <span
      className={className ?? 'font-serif text-lg leading-relaxed'}
      onClick={onClick}
      dangerouslySetInnerHTML={{ __html: rendered }}
    />
  );
}
