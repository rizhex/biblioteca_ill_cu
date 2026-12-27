import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { listMapaLocalidades } from '@/features/atlas/api';
import type { LocalidadMapaItem } from '@/features/atlas/types';

const MIN_SCALE = 0.5;
const MAX_SCALE = 4;
const ZOOM_FACTOR = 1.2;

function clamp(s: number) {
  return Math.max(MIN_SCALE, Math.min(MAX_SCALE, s));
}

export function AtlasMapaPage() {
  const [tipo, setTipo] = useState<'Rural' | 'Urbano'>('Rural');
  const [localidades, setLocalidades] = useState<LocalidadMapaItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [scale, setScale] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const dragRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const pinchRef = useRef<{ dist: number; scale: number } | null>(null);

  useEffect(() => {
    listMapaLocalidades()
      .then((r) => setLocalidades(r ?? []))
      .catch(() => setLocalidades([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setScale(1);
    setTx(0);
    setTy(0);
  }, [tipo]);

  const filtradas = useMemo(
    () => localidades.filter((l) => l.tipo === tipo),
    [localidades, tipo],
  );

  const imageSrc =
    tipo === 'Rural' ? '/atlas-map/rural3.png' : '/atlas-map/urbano3.png';

  const zoomBy = (factor: number) => setScale((s) => clamp(s * factor));
  const reset = () => {
    setScale(1);
    setTx(0);
    setTy(0);
  };

  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR);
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
  const stopDrag = () => {
    dragRef.current = null;
  };

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const [a, b] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
      pinchRef.current = { dist, scale };
    }
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length !== 2 || !pinchRef.current) return;
    const [a, b] = [e.touches[0], e.touches[1]];
    const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
    setScale(clamp(pinchRef.current.scale * (dist / pinchRef.current.dist)));
  };
  const onTouchEnd = () => {
    pinchRef.current = null;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/atlas" className="text-sm text-muted-foreground hover:text-foreground">
          ← Atlas
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
          Mapa de localidades
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Localidades donde se realizaron las encuestas del Atlas Lingüístico de Cuba.
          Arrastra para mover, rueda del ratón para acercar.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-md border border-border bg-card p-0.5">
          <button
            onClick={() => setTipo('Rural')}
            className={
              'rounded px-3 py-1.5 text-sm font-medium transition ' +
              (tipo === 'Rural'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground')
            }
          >
            Rurales ({localidades.filter((l) => l.tipo === 'Rural').length})
          </button>
          <button
            onClick={() => setTipo('Urbano')}
            className={
              'rounded px-3 py-1.5 text-sm font-medium transition ' +
              (tipo === 'Urbano'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground')
            }
          >
            Urbanas ({localidades.filter((l) => l.tipo === 'Urbano').length})
          </button>
        </div>
        <div className="ml-auto flex gap-1">
          <Button variant="secondary" size="sm" onClick={() => zoomBy(1 / ZOOM_FACTOR)} title="Alejar">
            <ZoomOut size={14} />
          </Button>
          <Button variant="secondary" size="sm" onClick={() => zoomBy(ZOOM_FACTOR)} title="Acercar">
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
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        className="relative h-[480px] overflow-hidden rounded-xl border border-border bg-card cursor-grab active:cursor-grabbing select-none touch-none"
      >
        <div
          className="flex h-full w-full items-center justify-center"
          style={{
            transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
            transformOrigin: 'center center',
          }}
        >
          <img
            src={imageSrc}
            alt={`Mapa de localidades ${tipo === 'Rural' ? 'rurales' : 'urbanas'}`}
            draggable={false}
            className="max-h-full max-w-full"
          />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium">
          <MapPin size={14} className="text-primary" />
          Leyenda — {tipo === 'Rural' ? 'Localidades rurales' : 'Localidades urbanas'}
        </div>
        {loading ? (
          <p className="text-sm text-muted-foreground">Cargando…</p>
        ) : (
          <ul className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {filtradas.map((l) => {
              const qs = new URLSearchParams({
                localidadId: l.idLocalidad,
                localidadNombre: l.nombre ?? '',
              });
              return (
                <li key={l.idLocalidad}>
                  <Link
                    to={`/atlas/informantes?${qs.toString()}`}
                    className="flex items-baseline gap-2 rounded px-2 py-1 transition hover:bg-muted"
                  >
                    <span className="inline-flex min-w-[2.5ch] justify-end text-xs font-medium text-primary">
                      {l.orden}.
                    </span>
                    <span className="flex-1">{l.nombre ?? `#${l.idLocalidad}`}</span>
                    <span className="text-xs text-muted-foreground">
                      {l.informantes}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
