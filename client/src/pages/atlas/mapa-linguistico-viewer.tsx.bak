import { useEffect, useRef, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/primitives';

const MIN_SCALE = 0.5;
const MAX_SCALE = 4;
const ZOOM_FACTOR = 1.2;

interface LegendItem { symbol: string; text: string; }
interface LegendGroup { title: string; items: LegendItem[]; }

interface Props {
  temaId: string;
  preguntaId: string;
  prefix: string;
  grupo: string;
  clase: string;
}

function clamp(s: number) {
  return Math.max(MIN_SCALE, Math.min(MAX_SCALE, s));
}

export function MapaLinguisticoViewer({ temaId, preguntaId, prefix, grupo, clase }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [legendGroups, setLegendGroups] = useState<LegendGroup[]>([]);
  const [pngUrl, setPngUrl] = useState<string | null>(null);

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

    let cancelled = false;

    fetch(htmlUrl, { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error('Mapa no disponible para esta pregunta');
        return r.text();
      })
      .then((html) => {
        if (cancelled) return;
        const doc = new DOMParser().parseFromString(html, 'text/html');

        const groups: LegendGroup[] = [];
        for (const l of Array.from(doc.querySelectorAll('.leyenda'))) {
          const titulo = l.querySelector('.leyenda-titulo')?.textContent?.trim() || '';
          const items: LegendItem[] = [];
          for (const li of Array.from(l.querySelectorAll('li'))) {
            const symbol = li.querySelector('.leyenda-simbolo')?.textContent?.trim() || '';
            const text = li.querySelector('.leyenda-texto')?.textContent?.trim() || '';
            if (symbol || text) items.push({ symbol, text });
          }
          if (items.length > 0) groups.push({ title: titulo, items });
        }
        setLegendGroups(groups);
        setPngUrl(`/atlas-map-old/Vol-I/lexico/mapas/${temaId}/${preguntaId}/${base}_3.png`);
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

  if (loading) {
    return <div className="p-8 text-center text-sm text-muted-foreground">Cargando mapa…</div>;
  }
  if (error) {
    return <div className="p-8 text-center text-sm text-muted-foreground">{error}</div>;
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-end gap-1">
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
                {g.items.map((item, j) => (
                  <span
                    key={j}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs"
                  >
                    {item.symbol && (
                      <span className="font-mono font-semibold text-primary">{item.symbol}</span>
                    )}
                    <span>{item.text}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
