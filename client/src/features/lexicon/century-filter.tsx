import type { SourceListItem } from './types';

export type CenturyValue = '' | 'xviii' | 'xix' | 'xx' | 'xxi' | 'sin-fecha';

const OPTIONS: Array<{ value: CenturyValue; label: string }> = [
  { value: '', label: 'Todos' },
  { value: 'xviii', label: 'XVIII' },
  { value: 'xix', label: 'XIX' },
  { value: 'xx', label: 'XX' },
  { value: 'xxi', label: 'XXI' },
  { value: 'sin-fecha', label: 'Sin fecha' },
];

const VALUE_TO_CENTURY: Record<string, string> = {
  xviii: 'XVIII', xix: 'XIX', xx: 'XX', xxi: 'XXI',
};

export function getPublishingCentury(date: string | null | undefined): string | null {
  if (!date) return null;
  const m = String(date).match(/^(\d{4})/);
  if (!m) return null;
  const y = parseInt(m[1], 10);
  if (y >= 1701 && y <= 1800) return 'XVIII';
  if (y >= 1801 && y <= 1900) return 'XIX';
  if (y >= 1901 && y <= 2000) return 'XX';
  if (y >= 2001 && y <= 2100) return 'XXI';
  return null;
}

export function matchesCentury(source: SourceListItem, siglo: CenturyValue): boolean {
  if (!siglo) return true;
  const c = getPublishingCentury(source.publishingDate);
  if (siglo === 'sin-fecha') return c === null;
  return c === VALUE_TO_CENTURY[siglo];
}

export function CenturyFilter({
  value,
  onChange,
  sources,
}: {
  value: CenturyValue;
  onChange: (v: CenturyValue) => void;
  sources: SourceListItem[];
}) {
  const counts = new Map<CenturyValue, number>();
  counts.set('', sources.length);
  for (const opt of OPTIONS) {
    if (!opt.value) continue;
    counts.set(opt.value, sources.filter((s) => matchesCentury(s, opt.value)).length);
  }
  return (
    <div>
      <div className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        Filtrar por siglo de publicaci&oacute;n
      </div>
      <div className="flex flex-wrap gap-1.5">
        {OPTIONS.map((opt) => {
          const active = value === opt.value;
          const count = counts.get(opt.value) ?? 0;
          const disabled = count === 0 && !active;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              disabled={disabled}
              className={
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ' +
                (active
                  ? 'border-primary bg-primary text-primary-foreground '
                  : disabled
                    ? 'border-border bg-card text-muted-foreground/40 cursor-not-allowed '
                    : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground ')
              }
            >
              <span>{opt.label}</span>
              <span className={active ? 'opacity-80' : ''}>({count})</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
