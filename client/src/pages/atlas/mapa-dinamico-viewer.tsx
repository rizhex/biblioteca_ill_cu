import { useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { getMapaDinamico } from '@/features/atlas/api';
import type {
  MapaDinamicoResponse,
  MapaDinamicoVariante,
} from '@/features/atlas/types';

const MIN_SCALE = 0.5;
const MAX_SCALE = 4;
const ZOOM_FACTOR = 1.2;

// Bounding box de Cuba (con margen). El API ya convierte pos_x/pos_y → lon/lat.
const LON_MIN = -85.5;
const LON_MAX = -73.5;
const LAT_MIN = 19.5;
const LAT_MAX = 23.5;

const VIEW_W = 1000;
const VIEW_H = 333;

function clamp(s: number) {
  return Math.max(MIN_SCALE, Math.min(MAX_SCALE, s));
}

function projectX(lon: number) {
  return ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * VIEW_W;
}

function projectY(lat: number) {
  return ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * VIEW_H;
}

function circleRadius(count: number) {
  return Math.min(20, 4 + Math.sqrt(count) * 2);
}

interface Props {
  preguntaId: string;
  grupo: string;
  clase: string;
}

export function MapaDinamicoViewer({ preguntaId, grupo, clase }: Props) {
  const [data, setData] = useState<MapaDinamicoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);

  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    setSelectedVariant(null);
    setScale(1);
    setTx(0);
    setTy(0);
    let cancelled = false;

    getMapaDinamico(preguntaId, grupo || undefined, clase || undefined)
      .then((r) => {
        if (!cancelled) {
          setData(r);
          setLoading(false);
        }
      })
      .catch((e: any) => {
        if (!cancelled) {
          setError(e?.message ?? 'Error cargando mapa');
          setLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [preguntaId, grupo, clase]);

  const allLocalities = useMemo(() => {
    if (!data) return [];
    const allV: MapaDinamicoVariante[] = [...data.variantes];
    if (data.otras) allV.push(data.otras);
    const source = selectedVariant
      ? allV.filter((v) => v.label === selectedVariant)
      : allV;
    const map = new Map<string, { orden: number; nombre: string; count: number }>();
    for (const v of source) {
      for (const loc of v.localidades) {
        const existing = map.get(loc.localidadId);
        if (existing) {
          existing.count += loc.count;
        } else {
          map.set(loc.localidadId, {
            orden: loc.orden ?? 0,
            nombre: loc.nombre ?? `#${loc.localidadId}`,
            count: loc.count,
          });
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.orden - b.orden);
  }, [data, selectedVariant]);

  const allVariants: MapaDinamicoVariante[] = useMemo(() => {
    if (!data) return [];
    const list = [...data.variantes];
    if (data.otras) list.push(data.otras);
    return list;
  }, [data]);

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
  if (!data || data.total === 0) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        Sin respuestas para esta combinación de filtros.
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-1">
        <div className="min-w-0 truncate text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            {data.pregunta ?? `Pregunta #${data.preguntaId}`}
          </span>
          {' · '}
          {data.total} respuesta{data.total === 1 ? '' : 's'}
        </div>
        <div className="flex shrink-0 items-center gap-1">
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
          <svg
            viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
            className="max-h-full max-w-full"
            style={{ width: '100%', height: '100%' }}
            preserveAspectRatio="xMidYMid meet"
          >
            <rect x={0} y={0} width={VIEW_W} height={VIEW_H} fill="#f0f7ff" />
            <image
              href="/atlas-map/cuba-provinces.svg"
              x={0}
              y={0}
              width={VIEW_W}
              height={VIEW_H}
              preserveAspectRatio="none"
            />

            {allVariants.filter((v) => !selectedVariant || v.label === selectedVariant).map((v) => {
              const isSelected = selectedVariant === v.label;
              const isDimmed = selectedVariant !== null && !isSelected;
              return v.localidades.map((loc, i) => {
                const cx = projectX(loc.lon);
                const cy = projectY(loc.lat);
                const r = circleRadius(loc.count);
                const showNumber = loc.orden !== null;
                return (
                  <g key={`${v.label}-${loc.localidadId}-${i}`}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill={v.color}
                      fillOpacity={0.85}
                      stroke={isSelected ? '#000' : '#fff'}
                      strokeWidth={isSelected ? 2 : 1}
                      style={{ cursor: 'pointer', transition: 'fill-opacity 0.2s' }}
                    >
                      <title>
                        {loc.nombre ?? `#${loc.localidadId}`} — {v.label}: {loc.count} respuesta{loc.count === 1 ? '' : 's'}
                      </title>
                    </circle>
                    {showNumber && !isDimmed && (
                      <text
                        x={cx}
                        y={cy}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize={Math.min(10, Math.max(6, r - 2))}
                        fill="white"
                        stroke="black"
                        strokeWidth={0.5}
                        paintOrder="stroke"
                        style={{ pointerEvents: 'none', userSelect: 'none', fontWeight: 600 }}
                      >
                        {loc.orden}
                      </text>
                    )}
                  </g>
                );
              });
            })}
          </svg>
        </div>
      </div>

      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Variantes
        </div>
        <div className="flex flex-wrap gap-1.5">
          {allVariants.map((v) => {
            const active = selectedVariant === v.label;
            return (
              <button
                key={v.label}
                type="button"
                onClick={() => setSelectedVariant(active ? null : v.label)}
                className={
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs transition hover:border-primary/60 ' +
                  (active ? 'border-primary bg-primary/10 ' : 'border-border bg-card ')
                }
                title="Filtrar por esta variante"
              >
                <span className="inline-block size-2.5 rounded-full" style={{ backgroundColor: v.color }} />
                <span>{v.label}</span>
                <span className="text-muted-foreground">({v.total})</span>
              </button>
            );
          })}
          {selectedVariant && (
            <button
              type="button"
              onClick={() => setSelectedVariant(null)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs transition hover:border-primary/60"
            >
              Mostrar todas
            </button>
          )}
        </div>
        {data.otras && (
          <p className="mt-2 text-xs text-muted-foreground">
            Las variantes fuera del top 5 se agrupan en "Otras".
          </p>
        )}
      </div>

      {allLocalities.length > 0 && (
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Localidades ({allLocalities.length}{selectedVariant ? ` — ${selectedVariant}` : ''})
          </div>
          <ul className="grid gap-x-4 gap-y-0.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
            {allLocalities.map((loc) => (
              <li key={loc.orden} className="flex items-baseline gap-1.5">
                <span className="inline-flex min-w-[2ch] justify-end font-mono font-semibold text-primary">
                  {loc.orden}.
                </span>
                <span className="flex-1 truncate">{loc.nombre}</span>
                <span className="text-muted-foreground">({loc.count})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
