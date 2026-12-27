import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapaLinguisticoViewer } from './mapa-linguistico-viewer';

interface Pregunta { id: string; label: string; }
interface Tema { id: string; value: string; label: string; preguntas: Pregunta[]; }
interface Manifest { temas: Tema[]; }

type TipoMapa = 'lex' | 'gll';
type Clase = 'Rural' | 'Urbano';
type Grupo = '' | '1' | '2' | '3';

export function AtlasMapasLinguisticosPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [imagesMap, setImagesMap] = useState<Record<string, string>>({});
  const [temaId, setTemaId] = useState('');
  const [preguntaId, setPreguntaId] = useState('');
  const [tipoMapa, setTipoMapa] = useState<TipoMapa>('gll');
  const [prefixActual, setPrefixActual] = useState('gll0');
  const [grupo, setGrupo] = useState<Grupo>('');
  const [clase, setClase] = useState<Clase>('Rural');
  const [notFoundQuery, setNotFoundQuery] = useState<string | null>(null);

  useEffect(() => {
    fetch('/atlas-map-old/manifest.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((m: Manifest) => {
        setManifest(m);
        const qParam = searchParams.get('pregunta');
        if (qParam) {
          for (const t of m.temas) {
            const found = t.preguntas.find((p) => p.id === qParam);
            if (found) {
              setTemaId(t.id);
              setPreguntaId(found.id);
              return;
            }
          }
          setNotFoundQuery(qParam);
        }
        const t = m.temas.find((x) => x.preguntas.length > 0) ?? m.temas[0];
        if (t) {
          setTemaId(t.id);
          if (t.preguntas[0]) setPreguntaId(t.preguntas[0].id);
        }
      })
      .catch(() => setManifest(null));

    fetch('/atlas-map-old/manifest-images.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((m: Record<string, string>) => setImagesMap(m ?? {}))
      .catch(() => setImagesMap({}));
  }, []);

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
    syncUrlPregunta(firstP);
  };

  const onChangePregunta = (newPreguntaId: string) => {
    setPreguntaId(newPreguntaId);
    syncUrlPregunta(newPreguntaId);
  };

  const onTipoMapaChange = (t: TipoMapa) => {
    setTipoMapa(t);
    setPrefixActual(t === 'lex' ? 'lex' : 'gll0');
  };

  const tema = useMemo(() => manifest?.temas.find((t) => t.id === temaId), [manifest, temaId]);
  const preguntaActual = useMemo(
    () => tema?.preguntas.find((p) => p.id === preguntaId) ?? null,
    [tema, preguntaId],
  );
  const questionImage = preguntaId ? imagesMap[preguntaId] ?? null : null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/atlas" className="text-sm text-muted-foreground hover:text-foreground">← Atlas</Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">Mapas lingüísticos</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Mapas originales del ALCu. La leyenda de respuestas es clickeable: filtra por variante.
        </p>
      </div>

      {notFoundQuery && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          La pregunta <strong>#{notFoundQuery}</strong> no tiene mapa lingüístico disponible.
        </div>
      )}

      {!manifest ? (
        <p className="text-sm text-muted-foreground">Cargando manifest…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Tema">
              <select value={temaId} onChange={(e) => onChangeTema(e.target.value)} className={selectCls}>
                {manifest.temas.map((t) => (
                  <option key={t.id} value={t.id} disabled={t.preguntas.length === 0}>
                    {t.label} ({t.preguntas.length})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Pregunta">
              <select value={preguntaId} onChange={(e) => onChangePregunta(e.target.value)} className={selectCls}>
                {(tema?.preguntas ?? []).map((p) => (
                  <option key={p.id} value={p.id}>{p.id}. {p.label}</option>
                ))}
              </select>
            </Field>
            <ToggleField label="Tipo de mapa">
              <TogglePair
                value={tipoMapa}
                onChange={onTipoMapaChange}
                options={[
                  { value: 'gll', label: 'Lingüístico' },
                  { value: 'lex', label: 'Sociolingüístico' },
                ]}
              />
            </ToggleField>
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
                  {preguntaActual?.label ?? `Pregunta ${preguntaId}`}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {tema?.label}
                </div>
              </div>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {temaId && preguntaId ? (
              <MapaLinguisticoViewer
                temaId={temaId}
                preguntaId={preguntaId}
                prefix={prefixActual}
                grupo={grupo}
                clase={clase}
                onPrefixChange={setPrefixActual}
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
  'h-9 w-full rounded-md border border-border bg-card px-2 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20';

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
