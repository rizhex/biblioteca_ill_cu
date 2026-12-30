import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapaDinamicoViewer } from './mapa-dinamico-viewer';

interface Pregunta { id: string; label: string; }
interface Tema { id: string; value: string; label: string; preguntas: Pregunta[]; }
interface Manifest { temas: Tema[]; }

type Clase = 'Rural' | 'Urbano';
type Grupo = '' | '1' | '2' | '3';

export function AtlasMapasLinguisticosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const preguntaParam = searchParams.get('pregunta');

  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [imagesMap, setImagesMap] = useState<Record<string, string>>({});
  const [temaId, setTemaId] = useState('');
  const [preguntaId, setPreguntaId] = useState('');
  const [customPreguntaId, setCustomPreguntaId] = useState<string | null>(null);
  const [grupo, setGrupo] = useState<Grupo>('');
  const [clase, setClase] = useState<Clase>('Rural');

  // Effect 1: fetch manifest + images (una sola vez)
  useEffect(() => {
    fetch('/atlas-map-old/manifest.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((m: Manifest) => setManifest(m))
      .catch(() => setManifest(null));

    fetch('/atlas-map-old/manifest-images.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((m: Record<string, string>) => setImagesMap(m ?? {}))
      .catch(() => setImagesMap({}));
  }, []);

  // Effect 2: sync state when manifest + URL param are ready (o cuando cambia la URL)
  useEffect(() => {
    if (!manifest) return;
    if (preguntaParam) {
      for (const t of manifest.temas) {
        const found = t.preguntas.find((p) => p.id === preguntaParam);
        if (found) {
          setTemaId(t.id);
          setPreguntaId(found.id);
          setCustomPreguntaId(null);
          return;
        }
      }
      setCustomPreguntaId(preguntaParam);
      setPreguntaId(preguntaParam);
      return;
    }
    const t = manifest.temas.find((x) => x.preguntas.length > 0) ?? manifest.temas[0];
    if (t) {
      setTemaId(t.id);
      if (t.preguntas[0]) setPreguntaId(t.preguntas[0].id);
    }
    setCustomPreguntaId(null);
  }, [manifest, preguntaParam]);

  const syncUrlPregunta = (id: string) => {
    const next = new URLSearchParams(searchParams);
    if (id) next.set('pregunta', id);
    else next.delete('pregunta');
    setSearchParams(next, { replace: true });
  };

  const onChangeTema = (newTemaId: string) => {
    const t = manifest?.temas.find((x) => x.id === newTemaId);
    const firstP = t?.preguntas[0]?.id ?? '';
    setTemaId(newTemaId);
    setPreguntaId(firstP);
    setCustomPreguntaId(null);
    syncUrlPregunta(firstP);
  };

  const onChangePregunta = (newPreguntaId: string) => {
    setPreguntaId(newPreguntaId);
    setCustomPreguntaId(null);
    syncUrlPregunta(newPreguntaId);
  };

  const backToTemas = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('pregunta');
    setSearchParams(next, { replace: true });
  };

  const tema = useMemo(() => manifest?.temas.find((t) => t.id === temaId), [manifest, temaId]);
  const preguntaActual = useMemo(
    () => tema?.preguntas.find((p) => p.id === preguntaId) ?? null,
    [tema, preguntaId],
  );
  const questionImage = preguntaId ? imagesMap[preguntaId] ?? null : null;

  const isCustomMode = customPreguntaId !== null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/atlas" className="text-sm text-muted-foreground hover:text-foreground">← Atlas</Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">Mapas lingüísticos</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Mapas dinámicos del ALCu. La leyenda es clickeable: filtrá por variante.
        </p>
      </div>

      {isCustomMode && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
          Mostrando la pregunta <strong>#{customPreguntaId}</strong> (fuera de los 6 temas publicados).
          <button type="button" onClick={backToTemas} className="ml-2 underline">
            volver a los temas
          </button>
        </div>
      )}

      {!manifest ? (
        <p className="text-sm text-muted-foreground">Cargando manifest…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Field label="Tema">
              <select
                value={temaId}
                onChange={(e) => onChangeTema(e.target.value)}
                disabled={isCustomMode}
                className={selectCls}
              >
                {isCustomMode && <option value="">— pregunta individual —</option>}
                {manifest.temas.map((t) => (
                  <option key={t.id} value={t.id} disabled={t.preguntas.length === 0}>
                    {t.label} ({t.preguntas.length})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Pregunta">
              <select
                value={preguntaId}
                onChange={(e) => onChangePregunta(e.target.value)}
                disabled={isCustomMode}
                className={selectCls}
              >
                {isCustomMode ? (
                  <option value={customPreguntaId ?? ''}>#{customPreguntaId}</option>
                ) : (
                  (tema?.preguntas ?? []).map((p) => (
                    <option key={p.id} value={p.id}>{p.id}. {p.label}</option>
                  ))
                )}
              </select>
            </Field>
            <Field label="Grupo etario">
              <select value={grupo} onChange={(e) => setGrupo(e.target.value as Grupo)} className={selectCls}>
                <option value="">Todos</option>
                <option value="1">1er Grupo Etario</option>
                <option value="2">2do Grupo Etario</option>
                <option value="3">3er Grupo Etario</option>
              </select>
            </Field>
            <ToggleField label="Clase">
              <TogglePair
                value={clase}
                onChange={setClase}
                options={[
                  { value: 'Rural', label: 'Rural' },
                  { value: 'Urbano', label: 'Urbano' },
                ]}
              />
            </ToggleField>
          </div>

          {questionImage && (
            <div className="flex flex-wrap items-start gap-4 rounded-xl border border-border bg-card p-4">
              <img
                src={`/atlas-map-old/Vol-I/images/preguntas/lexico/${questionImage}`}
                alt={preguntaActual?.label ?? 'Imagen de la pregunta'}
                className="max-h-48 rounded-md border border-border bg-white object-contain"
              />
              <div className="min-w-[200px] flex-1 pt-1">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Imagen de la pregunta
                </div>
                <div className="mt-1 font-serif text-lg font-semibold">
                  {preguntaActual?.label ?? `Pregunta #${preguntaId}`}
                </div>
                {tema && <div className="mt-1 text-xs text-muted-foreground">{tema.label}</div>}
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {preguntaId ? (
              <MapaDinamicoViewer
                preguntaId={preguntaId}
                grupo={grupo}
                clase={clase}
              />
            ) : (
              <p className="p-8 text-center text-sm text-muted-foreground">
                Seleccioná un tema con preguntas para ver el mapa.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

const selectCls =
  'h-9 w-full rounded-md border border-border bg-card px-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:opacity-50';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      {children}
    </label>
  );
}

function ToggleField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

function TogglePair<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
}) {
  return (
    <div className="inline-flex h-9 w-full rounded-md border border-border bg-card p-0.5">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={
            'flex-1 rounded px-2 text-xs font-medium transition ' +
            (value === opt.value
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground')
          }
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
