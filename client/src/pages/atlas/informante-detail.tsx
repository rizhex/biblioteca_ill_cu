import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronDown, Edit, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/auth.store';
import {
  createInformante,
  deleteInformante,
  getInformanteFicha,
  listPreguntas,
  listRespuestas,
  updateInformante,
} from '@/features/atlas/api';
import { api } from '@/lib/api';
import type {
  Informante,
  InformanteFichaResponse,
  TipoRespuesta,
} from '@/features/atlas/types';
import { InformanteEditor } from './informante-editor';

type Tab = 'datos' | 'temas' | 'respuestas';

export function AtlasInformanteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === 'admin' || user?.role === 'editor';
  const canDelete = user?.role === 'admin';
  const isNew = id === 'new';

  const [ficha, setFicha] = useState<InformanteFichaResponse | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('datos');
  const [editing, setEditing] = useState(isNew);
  const [deleting, setDeleting] = useState(false);

  const load = () => {
    if (isNew || !id) return;
    setLoading(true);
    setError(null);
    getInformanteFicha(id)
      .then((r) => {
        if (!r) {
          setError('Informante no encontrado');
          setFicha(null);
        } else {
          setFicha(r);
        }
      })
      .catch((e) => setError(e?.message ?? 'Error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, [id, isNew]);

  const handleSave = async (data: Partial<Informante>) => {
    if (isNew) {
      const created = await createInformante(data);
      setEditing(false);
      navigate(`/atlas/informantes/${created.idInformante}`, { replace: true });
    } else if (id) {
      await updateInformante(id, data);
      setEditing(false);
      load();
    }
  };

  const handleDelete = async () => {
    if (!id || !confirm(`¿Eliminar al informante #${id}?`)) return;
    setDeleting(true);
    try {
      await deleteInformante(id);
      navigate('/atlas');
    } catch (e: any) {
      setError(e?.message ?? 'Error eliminando');
    } finally {
      setDeleting(false);
    }
  };

  if (loading && !ficha) {
    return <div className="text-sm text-muted-foreground">Cargando informante…</div>;
  }

  if (error && !ficha && !isNew) {
    return (
      <div className="space-y-4">
        <Link to="/atlas" className="text-sm text-muted-foreground hover:text-foreground">
          ← Atlas
        </Link>
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  if (isNew) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Link to="/atlas" className="text-sm text-muted-foreground hover:text-foreground">
          ← Atlas
        </Link>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Nuevo informante</h1>
        <InformanteEditor
          onSave={handleSave}
          onCancel={() => navigate('/atlas')}
        />
      </div>
    );
  }

  if (!ficha) return null;

  const { informante, counts, temas } = ficha;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/atlas" className="text-sm text-muted-foreground hover:text-foreground">
          ← Atlas
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight">
              {informante.nombre || `Informante #${informante.idInformante}`}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              #{informante.idInformante}
              {informante.sexo && ` · ${informante.sexo}`}
              {informante.edad && ` · ${informante.edad} años`}
              {informante.lenguaHabla && ` · ${informante.lenguaHabla}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canEdit && !editing && (
              <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
                <Edit size={14} /> Editar
              </Button>
            )}
            {canDelete && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleDelete}
                disabled={deleting}
              >
                <Trash2 size={14} /> {deleting ? 'Eliminando…' : 'Eliminar'}
              </Button>
            )}
          </div>
        </div>
      </div>

      {editing ? (
        <InformanteEditor
          initial={informante}
          onSave={handleSave}
          onCancel={() => {
            setEditing(false);
            if (isNew) navigate('/atlas');
          }}
        />
      ) : (
        <>
          <div className="border-b border-border">
            <nav className="-mb-px flex gap-1">
              {(
                [
                  ['datos', 'Datos'],
                  ['temas', `Temas`],
                  [
                    'respuestas',
                    `Respuestas (${counts.fonetica + counts.gramatica + counts.lexico})`,
                  ],
                ] as Array<[Tab, string]>
              ).map(([idT, label]) => (
                <button
                  key={idT}
                  onClick={() => setTab(idT)}
                  className={
                    'inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition ' +
                    (tab === idT
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground')
                  }
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>

          {tab === 'datos' && <DatosTab informante={informante} />}
          {tab === 'temas' && <TemasTab temas={temas} />}
          {tab === 'respuestas' && (
            <RespuestasTab informanteId={informante.idInformante} counts={counts} />
          )}
        </>
      )}
    </div>
  );
}

// ---------- Tab Datos ----------

const DATO_LABELS: Array<[keyof Informante, string]> = [
  ['nombre', 'Nombre'],
  ['sexo', 'Sexo'],
  ['edad', 'Edad'],
  ['escolaridad', 'Escolaridad'],
  ['nivelEscolaridad', 'Nivel de escolaridad'],
  ['lenguaHabla', 'Lengua que habla'],
  ['nombreLengua', 'Nombre de la lengua'],
  ['grupoEtario', 'Grupo etario'],
  ['profesion', 'Profesión'],
  ['entrevistador', 'Entrevistador'],
  ['fecha', 'Fecha'],
  ['tiempoEntrevista', 'Tiempo de entrevista'],
  ['extension', 'Extensión'],
  ['colorPiel', 'Color de piel'],
  ['origenSocial', 'Origen social'],
  ['oriundez', 'Oriundez'],
  ['oriundezMadre', 'Oriundez madre'],
  ['oriundezPadre', 'Oriundez padre'],
  ['oriundezAbuela', 'Oriundez abuela'],
  ['oriundezAbuelo', 'Oriundez abuelo'],
  ['oriundezConyuge', 'Oriundez cónyuge'],
  ['viajes', 'Viajes'],
  ['temasEntrevista', 'Temas de entrevista'],
  ['paisHablaMejor', 'País habla mejor'],
  ['paisHablaPeor', 'País habla peor'],
  ['regionHablaMejor', 'Región habla mejor'],
  ['regionHablaPeor', 'Región habla peor'],
  ['consideracionesLenguaPais', 'Consideraciones lengua país'],
  ['consideracionesLenguaPaises', 'Consideraciones lengua países'],
  ['fechaNacimiento', 'Fecha de nacimiento'],
];

function DatosTab({ informante }: { informante: Informante }) {
  const rows = DATO_LABELS.filter(([k]) => {
    const v = (informante as any)[k];
    return v !== null && v !== undefined && v !== '';
  });
  if (!rows.length) {
    return <p className="text-sm text-muted-foreground">Sin datos personales registrados.</p>;
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {rows.map(([k, label]) => (
        <div key={String(k)} className="rounded-md border border-border bg-card p-3">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          <div className="mt-1 break-words text-sm">{String((informante as any)[k])}</div>
        </div>
      ))}
    </div>
  );
}

// ---------- Tab Temas ----------

function TemasTab({
  temas,
}: {
  temas: { fonetica: Array<{ idTema: string; nombre: string | null }>; gramatica: Array<{ idTema: string; nombre: string | null }>; lexica: Array<{ idTema: string; nombre: string | null }> };
}) {
  const cols: Array<{ label: string; list: Array<{ idTema: string; nombre: string | null }> }> = [
    { label: 'Fonética', list: temas.fonetica },
    { label: 'Gramática', list: temas.gramatica },
    { label: 'Léxico', list: temas.lexica },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {cols.map((c) => (
        <div key={c.label} className="rounded-md border border-border bg-card p-3">
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {c.label} ({c.list.length})
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {c.list.length === 0 && (
              <span className="text-xs text-muted-foreground">—</span>
            )}
            {c.list.map((t) => (
              <span
                key={t.idTema}
                className="inline-flex items-center rounded-full border border-border bg-muted/40 px-2 py-0.5 text-xs"
              >
                {t.nombre ?? `#${t.idTema}`}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------- Tab Respuestas ----------

const PAGE_SIZE = 30;

function RespuestasTab({
  informanteId,
  counts,
}: {
  informanteId: string;
  counts: { fonetica: number; gramatica: number; lexico: number };
}) {
  return (
    <div className="space-y-3">
      <RespuestasSection tipo="fonetica" informanteId={informanteId} initialCount={counts.fonetica} />
      <RespuestasSection tipo="gramatica" informanteId={informanteId} initialCount={counts.gramatica} />
      <RespuestasSection tipo="lexico" informanteId={informanteId} initialCount={counts.lexico} />
    </div>
  );
}

function labelFor(tipo: TipoRespuesta) {
  return tipo === 'fonetica' ? 'fonéticas' : tipo === 'gramatica' ? 'gramáticas' : 'léxicas';
}

function RespuestasSection({
  tipo,
  informanteId,
  initialCount,
}: {
  tipo: TipoRespuesta;
  informanteId: string;
  initialCount: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [total, setTotal] = useState(initialCount);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [preguntasMap, setPreguntasMap] = useState<Map<string, string>>(new Map());
  const [loadingPreguntas, setLoadingPreguntas] = useState(false);

  // Cargar respuestas al expandir / cambiar página
  useEffect(() => {
    if (!expanded) return;
    setLoading(true);
    listRespuestas(tipo, { informanteId, page, limit: PAGE_SIZE })
      .then((r) => {
        setItems((prev) => (page === 1 ? r.data : [...prev, ...r.data]));
        setTotal(r.total);
      })
      .catch(() => {
        if (page === 1) {
          setItems([]);
          setTotal(0);
        }
      })
      .finally(() => setLoading(false));
  }, [expanded, page, tipo, informanteId]);

  // Cargar preguntas una sola vez (map id → texto)
  useEffect(() => {
    if (!expanded || preguntasMap.size > 0 || loadingPreguntas) return;
    setLoadingPreguntas(true);
    const loader =
      tipo === 'lexico'
        ? api<any[]>('/digecu/preguntas')
        : listPreguntas(tipo, 1, 500);
    loader
      .then((rows) => {
        const arr = Array.isArray(rows) ? rows : (rows as any).data ?? [];
        const m = new Map<string, string>();
        for (const r of arr) {
          const id = String(r.id_pregunta ?? r.idPregunta ?? r.id ?? '');
          if (id && r.pregunta) m.set(id, r.pregunta);
        }
        setPreguntasMap(m);
      })
      .catch(() => setPreguntasMap(new Map()))
      .finally(() => setLoadingPreguntas(false));
  }, [expanded, tipo, preguntasMap.size, loadingPreguntas]);

  const more = total > items.length;

  return (
    <div className="rounded-md border border-border bg-card">
      <button
        onClick={() => setExpanded((e) => !e)}
        className="flex w-full items-center justify-between p-3 text-left"
      >
        <span className="text-sm">
          <span className="font-medium">Respuestas {labelFor(tipo)}</span>
          <span className="ml-2 text-muted-foreground">({initialCount})</span>
        </span>
        <ChevronDown
          size={16}
          className={'transition ' + (expanded ? 'rotate-180' : '')}
        />
      </button>
      {expanded && (
        <div className="border-t border-border">
          {loading && page === 1 && (
            <p className="p-3 text-sm text-muted-foreground">Cargando respuestas…</p>
          )}
          {!loading && items.length === 0 && (
            <p className="p-3 text-sm text-muted-foreground">Sin respuestas.</p>
          )}
          {items.length > 0 && (
            <ul className="divide-y divide-border">
              {items.map((r) => (
                <li key={r.idRespuesta} className="px-3 py-2 text-sm">
                  <div className="text-xs text-muted-foreground">
                    {preguntasMap.get(String(r.pregunta_idPregunta)) ??
                      (loadingPreguntas ? '…' : `pregunta #${r.pregunta_idPregunta}`)}
                  </div>
                  <RespuestaBody tipo={tipo} r={r} />
                </li>
              ))}
            </ul>
          )}
          {more && (
            <div className="border-t border-border p-3 text-center">
              <Button
                variant="secondary"
                size="sm"
                disabled={loading}
                onClick={() => setPage((p) => p + 1)}
              >
                {loading ? 'Cargando…' : `Cargar más (${items.length}/${total})`}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RespuestaBody({ tipo, r }: { tipo: TipoRespuesta; r: any }) {
  if (tipo === 'fonetica') {
    return (
      <div className="mt-0.5 space-y-0.5">
        {r.respuestaFonetica && (
          <div className="font-medium">{r.respuestaFonetica}</div>
        )}
        {r.respuestaOriginal && (
          <div className="text-muted-foreground">{r.respuestaOriginal}</div>
        )}
        {(r.primerAlofono || r.segundoAlofono) && (
          <div className="text-xs text-muted-foreground">
            {r.primerAlofono && <>1er alófono: <em>{r.primerAlofono}</em></>}
            {r.primerAlofono && r.segundoAlofono && ' · '}
            {r.segundoAlofono && <>2do alófono: <em>{r.segundoAlofono}</em></>}
          </div>
        )}
      </div>
    );
  }
  if (tipo === 'gramatica') {
    return (
      <div className="mt-0.5 space-y-0.5">
        {r.respuestaGramatica && <div className="font-medium">{r.respuestaGramatica}</div>}
        {r.respuestaOriginal && (
          <div className="text-muted-foreground">{r.respuestaOriginal}</div>
        )}
        {(r.respuestaPrincipal || r.respuestaSecundaria) && (
          <div className="text-xs text-muted-foreground">
            {r.respuestaPrincipal && <>principal: {r.respuestaPrincipal}</>}
            {r.respuestaPrincipal && r.respuestaSecundaria && ' · '}
            {r.respuestaSecundaria && <>secundaria: {r.respuestaSecundaria}</>}
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="mt-0.5 space-y-0.5">
      {r.respuestaLexico && <div className="font-medium">{r.respuestaLexico}</div>}
      {r.respuestaOriginal && (
        <div className="text-muted-foreground">{r.respuestaOriginal}</div>
      )}
      {(r.primeraFonetica || r.segundaFonetica) && (
        <div className="text-xs text-muted-foreground">
          {r.primeraFonetica && <em>{r.primeraFonetica}</em>}
          {r.primeraFonetica && r.segundaFonetica && ' · '}
          {r.segundaFonetica && <em>{r.segundaFonetica}</em>}
        </div>
      )}
    </div>
  );
}
