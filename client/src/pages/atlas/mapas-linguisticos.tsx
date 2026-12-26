import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';

interface Pregunta { id: string; label: string; }
interface Tema { id: string; value: string; label: string; preguntas: Pregunta[]; }
interface Manifest { temas: Tema[]; }

const PREFIXES = ['lex', 'gll', 'gll0', 'gll1', 'gll2', 'gll3', 'gll4', 'gll5'] as const;
const GRUPOS = ['', '1', '2', '3'] as const;
const CLASES = ['Rural', 'Urbano'] as const;

const BASE = '/atlas-map-old/Vol-I/lexico/mapas';

export function AtlasMapasLinguisticosPage() {
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [temaId, setTemaId] = useState('');
  const [preguntaId, setPreguntaId] = useState('');
  const [prefix, setPrefix] = useState('lex');
  const [grupo, setGrupo] = useState('1');
  const [clase, setClase] = useState('Rural');

  useEffect(() => {
    fetch('/atlas-map-old/manifest.json', { cache: 'no-store' })
      .then((r) => r.json())
      .then((m: Manifest) => {
        setManifest(m);
        const t = m.temas.find((x) => x.preguntas.length > 0) ?? m.temas[0];
        if (t) {
          setTemaId(t.id);
          if (t.preguntas[0]) setPreguntaId(t.preguntas[0].id);
        }
      })
      .catch(() => setManifest(null));
  }, []);

  const tema = useMemo(() => manifest?.temas.find((t) => t.id === temaId), [manifest, temaId]);

  const gruposValidos = useMemo(
    () => GRUPOS.filter((g) => !(g === '' && prefix === 'lex')),
    [prefix],
  );

  const url = useMemo(() => {
    if (!temaId || !preguntaId) return null;
    return `${BASE}/${temaId}/${preguntaId}/${prefix}_${grupo}_${clase}__.html`;
  }, [temaId, preguntaId, prefix, grupo, clase]);

  const onLoad = (e: React.SyntheticEvent<HTMLIFrameElement>) => {
    const doc = e.currentTarget.contentDocument;
    if (!doc) return;
    const style = doc.createElement('style');
    style.textContent = `
      #main_header, #top_menu, #top_submenu, .block_shadow,
      #main_body > div[style*="text-align:right"][style*="font-size:7pt"],
      .map-bar { display: none !important; }
      html, body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; }
      #main_body { width: 100% !important; }
    `;
    doc.head.appendChild(style);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/atlas" className="text-sm text-muted-foreground hover:text-foreground">← Atlas</Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">Mapas lingüísticos</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Mapas originales del ALCu: variación léxica por localidad y variable social.
        </p>
      </div>

      {!manifest ? (
        <p className="text-sm text-muted-foreground">Cargando manifest…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Tema">
              <select
                value={temaId}
                onChange={(e) => {
                  const t = manifest.temas.find((x) => x.id === e.target.value);
                  setTemaId(e.target.value);
                  setPreguntaId(t?.preguntas[0]?.id ?? '');
                }}
                className={selectCls}
              >
                {manifest.temas.map((t) => (
                  <option key={t.id} value={t.id} disabled={t.preguntas.length === 0}>
                    {t.label} ({t.preguntas.length})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Pregunta">
              <select value={preguntaId} onChange={(e) => setPreguntaId(e.target.value)} className={selectCls}>
                {(tema?.preguntas ?? []).map((p) => (
                  <option key={p.id} value={p.id}>{p.id}. {p.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Tipo de mapa">
              <select
                value={prefix}
                onChange={(e) => {
                  const np = e.target.value;
                  setPrefix(np);
                  if (np === 'lex' && grupo === '') setGrupo('1');
                }}
                className={selectCls}
              >
                {PREFIXES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Grupo social">
              <select value={grupo} onChange={(e) => setGrupo(e.target.value)} className={selectCls}>
                {gruposValidos.map((g) => (
                  <option key={g || 'all'} value={g}>{g || 'Todos'}</option>
                ))}
              </select>
            </Field>
            <Field label="Clase">
              <select value={clase} onChange={(e) => setClase(e.target.value)} className={selectCls}>
                {CLASES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
          </div>

          {url && (
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="truncate">{url}</span>
              <a href={url} target="_blank" rel="noreferrer"
                 className="ml-2 inline-flex shrink-0 items-center gap-1 text-primary hover:underline">
                Abrir en pestaña nueva <ExternalLink size={11} />
              </a>
            </div>
          )}

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {url ? (
              <iframe
                key={url}
                src={url}
                onLoad={onLoad}
                title="Mapa lingüístico"
                className="w-full"
                style={{ height: '1400px', border: 'none' }}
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
