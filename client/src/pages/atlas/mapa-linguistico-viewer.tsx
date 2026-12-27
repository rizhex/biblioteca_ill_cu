import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Maximize2, Users as UsersIcon, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/auth.store';

const MIN_SCALE = 0.5;
const MAX_SCALE = 4;
const ZOOM_FACTOR = 1.2;

interface LegendItem {
  color: string | null;
  symbol: string;
  text: string;
  frequency: number | null;
  variant: string | undefined;
}

interface LegendGroup {
  title: string;
  items: LegendItem[];
  isRespuestas: boolean;
}

interface Props {
  temaId: string;
  preguntaId: string;
  prefix: string;
  grupo: string;
  clase: string;
  onPrefixChange?: (newPrefix: string) => void;
}

function clamp(s: number) {
  return Math.max(MIN_SCALE, Math.min(MAX_SCALE, s));
}

function extractTrailingNumber(text: string): { text: string; num: number | null } {
  const m = text.match(/^(.*?)(\d+)\s*$/);
  if (!m) return { text: text.trim(), num: null };
  return { text: m[1].trim(), num: parseInt(m[2], 10) };
}

function extractBgColor(symbolEl: Element | null): string | null {
  if (!symbolEl) return null;
  const img = symbolEl.querySelector('img');
  if (!img) return null;
  const style = img.getAttribute('style') || '';
  const m = style.match(/background\s*:\s*([^;]+)/i);
  return m ? m[1].trim() : null;
}

function extractVariant(aEl: Element | null | undefined): string | undefined {
  if (!aEl) return undefined;
  const onclick = aEl.getAttribute('onclick') || '';
  const m = onclick.match(/verMapa\(\s*['"]?(\d*)['"]?\s*\)/);
  if (!m) return undefined;
  return m[1];
}

export function MapaLinguisticoViewer({ temaId, preguntaId, prefix, grupo, clase, onPrefixChange }: Props) {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [legendGroups, setLegendGroups] = useState<LegendGroup[]>([]);
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);

  const base = `${prefix}_${grupo}_${clase}__`;
  const htmlUrl = `/atlas-map-old/Vol-I/lexico/mapas/${temaId}/${preguntaId}/${base}.html`;

  useEffect(() => {
    setLoading(true);
    setError(null);
    setScale(1);
    setTx(0);
    setTy(0);
    setLegendGroups([]);
    setPngUrl(null);
    setPdfUrl(null);

    let cancelled = false;

    fetch(htmlUrl, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error('Mapa no disponible para esta combinación');
        return r.text();
      })
      .then((html) => {
        if (cancelled) return;
        const doc = new DOMParser().parseFromString(html, 'text/html');

        const pdfLink = doc.querySelector('a#pdf');
        const pdfHref = pdfLink?.getAttribute('href') || null;

        const groups: LegendGroup[] = [];
        for (const l of Array.from(doc.querySelectorAll('.leyenda'))) {
          const titulo = l.querySelector('.leyenda-titulo')?.textContent?.trim() || '';
          const isRespuestas = /RESPUESTA/i.test(titulo);

          const items: LegendItem[] = [];
          for (const li of Array.from(l.querySelectorAll('li'))) {
            const symbolEl = li.querySelector('.leyenda-simbolo');
            const textEl = li.querySelector('.leyenda-texto');
            const aEl = textEl?.querySelector('a');

            const symbolRaw = symbolEl?.textContent?.trim() || '';
            const textRaw = textEl?.textContent?.trim() || '';
            if (!symbolRaw && !textRaw) continue;

            if (isRespuestas) {
              const { text, num } = extractTrailingNumber(textRaw);
              const variant = extractVariant(aEl);
              const color = extractBgColor(symbolEl);
              items.push({ color, symbol: '', text, frequency: num, variant });
            } else {
              items.push({ color: null, symbol: symbolRaw, text: textRaw, frequency: null, variant: undefined });
            }
          }

          if (isRespuestas) {
            const todasA = Array.from(l.querySelectorAll('a')).find((a) => {
              const oc = a.getAttribute('onclick') || '';
              return /verMapa\(\s*''\s*\)/.test(oc) || /verMapa\(\s*""\s*\)/.test(oc);
            });
            if (todasA) {
              items.push({ color: null, symbol: '', text: 'Todas las respuestas', frequency: null, variant: '' });
            }
          }

          if (items.length > 0) groups.push({ title: titulo, items, isRespuestas });
        }

        setLegendGroups(groups);
        setPngUrl(`/atlas-map-old/Vol-I/lexico/mapas/${temaId}/${preguntaId}/${base}_3.png`);
        if (pdfHref) {
          const fullPdf = pdfHref.startsWith('/') || pdfHref.startsWith('http')
            ? pdfHref
            : `/atlas-map-old/Vol-I/lexico/mapas/${temaId}/${preguntaId}/${pdfHref}`;
          setPdfUrl(fullPdf);
        }
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e?.message || 'No se pudo cargar el mapa');
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, [htmlUrl, base, temaId, preguntaId]);

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setScale((s) => clamp(s * (e.deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR)));
  };
  const onMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    dragRef.current = { x: e.clientX, y: e.clientY, tx, ty };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current) return;
    const d = dragRef.current;
    setTx(d.tx + (e.clientX - d.x));
    setTy(d.ty + (e.clientY - d.y));
  };
  const stopDrag = () => { dragRef.current = null; };
  const reset = () => { setScale(1); setTx(0); setTy(0); };

  const handleVariantClick = (variant: string) => {
    if (!onPrefixChange) return;
    onPrefixChange(variant === '' ? 'gll' : `gll${variant}`);
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-muted-foreground">Cargando mapa…</div>;
  }
  if (error) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        <p>{error}</p>
        <p className="mt-1 text-xs">Probá con otro grupo etario o clase.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-1">
        <div className="flex items-center gap-2">
          {pdfUrl && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <FileText size={14} /> PDF
            </a>
          )}
          {isAdmin && (
            <Link
              to={`/atlas/preguntas/${preguntaId}/respuestas`}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <UsersIcon size={14} /> Ver informantes
            </Link>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="secondary" size="sm" onClick={() => setScale((s) => clamp(s / ZOOM_FACTOR))} title="Alejar">
            <ZoomOut size={14} />
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setScale((s) => clamp(s * ZOOM_FACTOR))} title="Acercar">
            <ZoomIn size={14} />
          </Button>
          <Button variant="secondary" size="sm" onClick={reset} title="Centrar">
            <Maximize2 size={14} /> Centrar
          </Button>
        </div>
      </div>

      <div
        onWheel={onWheel}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={stopDrag}
        onMouseLeave={stopDrag}
        className="relative h-[500px] overflow-hidden rounded-xl border border-border bg-white cursor-grab active:cursor-grabbing select-none touch-none"
      >
        <div
          className="flex h-full w-full items-center justify-center"
          style={{
            transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
            transformOrigin: 'center center',
          }}
        >
          {pngUrl && (
            <img src={pngUrl} alt="Mapa lingüístico" draggable={false} className="max-h-full max-w-full" />
          )}
        </div>
      </div>

      {legendGroups.length > 0 && (
        <div className="space-y-4">
          {legendGroups.map((g, i) => (
            <div key={i}>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {g.title || 'Leyenda'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {g.items.map((item, j) => {
                  const clickable = g.isRespuestas && item.variant !== undefined && !!onPrefixChange;
                  const active = g.isRespuestas && item.variant !== undefined && (
                    (item.variant === '' && prefix === 'gll') ||
                    (item.variant !== '' && prefix === `gll${item.variant}`)
                  );
                  const chipClass =
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs transition ' +
                    (clickable ? 'cursor-pointer hover:border-primary/60 ' : '') +
                    (active ? 'border-primary bg-primary/10 ' : 'border-border bg-card ');
                  const inner = (
                    <>
                      {item.color && (
                        <span className="inline-block size-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      )}
                      {item.symbol && (
                        <span className="font-mono font-semibold text-primary">{item.symbol}</span>
                      )}
                      <span>{item.text}</span>
                      {item.frequency !== null && (
                        <span className="text-muted-foreground">({item.frequency})</span>
                      )}
                    </>
                  );
                  return clickable ? (
                    <button
                      key={j}
                      type="button"
                      onClick={() => handleVariantClick(item.variant!)}
                      className={chipClass}
                      title="Filtrar por esta variante"
                    >
                      {inner}
                    </button>
                  ) : (
                    <span key={j} className={chipClass}>{inner}</span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
