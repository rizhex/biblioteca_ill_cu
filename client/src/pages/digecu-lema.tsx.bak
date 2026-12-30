import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Pencil, Plus, Save, Search, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/auth.store';
import { toast } from 'sonner';
import {
  addDigecuMn, createDigecuDefinicion, createDigecuHijo, createDigecuLema,
  deleteDigecuDefinicion, deleteDigecuHijo, deleteDigecuLema,
  getAtlasRespuestasForLema, type AtlasRespuestasForLema,
  getLemaFicha, listDigecuLocalidades, listDigecuMarcas, listDigecuPreguntas,
  removeDigecuMn, updateDigecuDefinicion, updateDigecuLema,
  type HijoKind, type LemaFicha, type DefinicionFicha,
} from '@/features/digecu/api';

interface PreguntaPick { id: string; pregunta: string | null; }

function Chip({ children, onRemove }: { children: React.ReactNode; onRemove?: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs">
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-0.5 text-muted-foreground hover:text-destructive"
          title="Quitar"
        >
          <X size={11} />
        </button>
      )}
    </span>
  );
}

function PreguntaSelector({ value, onChange, canEdit }: {
  value: PreguntaPick | null;
  onChange: (v: PreguntaPick | null) => void;
  canEdit: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [results, setResults] = useState<{ id_pregunta: string; pregunta: string | null }[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(() => {
      listDigecuPreguntas(q, 1, 20)
        .then((r) => { if (!cancelled) setResults(r.items); })
        .catch(() => { if (!cancelled) setResults([]); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [q, open]);

  if (!canEdit) {
    return (
      <span className="text-xs italic text-muted-foreground">
        {value?.pregunta ?? '—'}
      </span>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => { setOpen((x) => !x); setQ(''); }}
        className="w-full rounded-md border border-border bg-card px-3 py-1.5 text-left text-xs hover:bg-muted/40"
      >
        {value?.pregunta
          ? value.pregunta.slice(0, 70) + (value.pregunta.length > 70 ? '…' : '')
          : <span className="text-muted-foreground">— Seleccionar pregunta —</span>}
      </button>
      {open && (
        <div className="absolute z-20 mt-1 w-full min-w-[420px] rounded-md border border-border bg-card shadow-lg">
          <div className="flex items-center gap-2 border-b border-border p-2">
            <Search size={14} className="text-muted-foreground shrink-0" />
            <input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar pregunta…"
              className="flex-1 bg-transparent text-sm outline-none"
            />
            <button
              type="button"
              onClick={() => { onChange(null); setOpen(false); }}
              className="text-xs text-muted-foreground hover:text-destructive"
            >
              quitar
            </button>
          </div>
          <ul className="max-h-72 overflow-y-auto">
            {loading && <li className="px-3 py-2 text-xs text-muted-foreground">Buscando…</li>}
            {!loading && results.length === 0 && (
              <li className="px-3 py-2 text-xs text-muted-foreground">Sin resultados.</li>
            )}
            {results.map((r) => (
              <li key={r.id_pregunta}>
                <button
                  type="button"
                  onClick={() => {
                    onChange({ id: r.id_pregunta, pregunta: r.pregunta });
                    setOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-xs hover:bg-muted/50"
                >
                  {r.pregunta?.slice(0, 140) ?? '—'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function DefinicionCard({
  def, lema, marcas, localidades, canEdit, onSaved, onDelete, onCreateHijo,
}: {
  def: DefinicionFicha;
  lema: LemaFicha;
  marcas: { id_marca: string; marca: string | null; descripcion: string | null }[];
  localidades: { id: string; nombre: string | null; provinciaId: string | null }[];
  canEdit: boolean;
  onSaved: (d: DefinicionFicha) => void;
  onDelete: () => void;
  onCreateHijo: (kind: HijoKind, text: string) => Promise<any | null>;
}) {
  const raw: any = def as any;
  const [definicion, setDefinicion] = useState(def.definicion ?? '');
  const [observacion, setObservacion] = useState(def.observacion ?? '');
  const [orden, setOrden] = useState<number | null>(def.orden);
  const [respuesta, setRespuesta] = useState(def.respuesta ?? '');
  const [noMostrar, setNoMostrar] = useState<boolean>(!!(raw.no_mostrar ?? def.noMostrar));
  const [marcaId, setMarcaId] = useState<string>(def.marca?.id ?? '');
  const [compuestoId, setCompuestoId] = useState<string>(def.compuesto?.id ?? '');
  const [unidadId, setUnidadId] = useState<string>(def.unidad?.id ?? '');
  const [pregunta, setPregunta] = useState<PreguntaPick | null>(
    def.pregunta ? { id: def.pregunta.id, pregunta: def.pregunta.pregunta } : null,
  );
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [geos, setGeos] = useState(def.geosinonimos);
  const [vars, setVars] = useState(def.variantes);
  const [locs, setLocs] = useState(def.localidades);

  const mark = () => setDirty(true);
  const [creatingKind, setCreatingKind] = useState<HijoKind | null>(null);
  const [newText, setNewText] = useState('');
  const [creatingBusy, setCreatingBusy] = useState(false);

  async function handleCreate() {
    const t = newText.trim();
    if (!t || !creatingKind) return;
    setCreatingBusy(true);
    try {
      const created = await onCreateHijo(creatingKind, t);
      if (!created) return;
      if (creatingKind === 'compuesto') {
        setCompuestoId(String(created.id_compuesto));
        mark();
      } else if (creatingKind === 'unidad') {
        setUnidadId(String(created.id_unidad));
        mark();
      } else if (creatingKind === 'geosinonimo') {
        await addDigecuMn(def.id, 'geosinonimo', String(created.id_geosinonimo));
        setGeos((x) => [...x, { id: String(created.id_geosinonimo), texto: created.geosinonimo_texto }]);
        mark();
      } else if (creatingKind === 'variante') {
        await addDigecuMn(def.id, 'variante', String(created.id_variante));
        setVars((x) => [...x, { id: String(created.id_variante), texto: created.variantes_texto }]);
        mark();
      }
      setCreatingKind(null);
      setNewText('');
    } catch (e: any) {
      toast.error(e?.message ?? 'Error');
    } finally {
      setCreatingBusy(false);
    }
  }

  async function save() {
    setSaving(true);
    try {
      await updateDigecuDefinicion(def.id, {
        definicion: definicion || null,
        observacion: observacion || null,
        orden,
        respuesta: respuesta || null,
        no_mostrar: noMostrar ? 1 : 0,
        marca_gramatical_id_marca: marcaId || null,
        compuesto_id_compuesto: compuestoId || null,
        unidad_id_unidad: unidadId || null,
        pregunta_id_pregunta: pregunta?.id ?? null,
      });
      onSaved({
        ...def,
        definicion, observacion, orden, respuesta,
        marca: marcaId ? { id: marcaId, marca: marcas.find((m) => m.id_marca === marcaId)?.marca ?? null, descripcion: null } : null,
        compuesto: compuestoId ? { id: compuestoId, compuesto: lema.compuestos.find((c) => c.id_compuesto === compuestoId)?.compuesto ?? null } : null,
        unidad: unidadId ? { id: unidadId, unidad: lema.unidades.find((u) => u.id_unidad === unidadId)?.unidad ?? null } : null,
        pregunta: pregunta ? { id: pregunta.id, pregunta: pregunta.pregunta, subcampo: null, cientifico: null, tema: null } : null,
      } as DefinicionFicha);
      setDirty(false);
      toast.success('Definición guardada');
    } catch (e: any) {
      toast.error(e?.message ?? 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  }

  async function addMn(kind: 'geosinonimo' | 'variante' | 'localidad', targetId: string) {
    if (!targetId) return;
    try {
      await addDigecuMn(def.id, kind, targetId);
      if (kind === 'geosinonimo') {
        const t = lema.geosinonimos.find((g) => g.id_geosinonimo === targetId);
        if (t) setGeos((x) => [...x, { id: targetId, texto: t.geosinonimo_texto }]);
      } else if (kind === 'variante') {
        const t = lema.variantes.find((v) => v.id_variante === targetId);
        if (t) setVars((x) => [...x, { id: targetId, texto: t.variantes_texto }]);
      } else {
        const t = localidades.find((l) => l.id === targetId);
        if (t) setLocs((x) => [...x, { id: targetId, nombre: t.nombre, municipio: null, zona: null, tipo: null, provinciaId: t.provinciaId, posX: null, posY: null, latitud: null, longitud: null }]);
      }
    } catch (e: any) { toast.error(e?.message ?? 'Error'); }
  }

  async function removeMn(kind: 'geosinonimo' | 'variante' | 'localidad', targetId: string) {
    try {
      await removeDigecuMn(def.id, kind, targetId);
      if (kind === 'geosinonimo') setGeos((x) => x.filter((g) => g.id !== targetId));
      else if (kind === 'variante') setVars((x) => x.filter((v) => v.id !== targetId));
      else setLocs((x) => x.filter((l) => l.id !== targetId));
    } catch (e: any) { toast.error(e?.message ?? 'Error'); }
  }

  const availGeos = lema.geosinonimos.filter((g) => !geos.some((x) => x.id === g.id_geosinonimo));
  const availVars = lema.variantes.filter((v) => !vars.some((x) => x.id === v.id_variante));
  const availLocs = localidades.filter((l) => !locs.some((x) => x.id === l.id));

  return (
    <article className="space-y-3 rounded-xl border border-border bg-card p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <span className="grid size-6 place-items-center rounded-full bg-muted text-[11px]">#{def.id}</span>
          Definición
        </div>
        {canEdit && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={save} disabled={!dirty || saving}>
              <Save size={12} /> {saving ? 'Guardando…' : 'Guardar'}
            </Button>
            <button
              type="button"
              onClick={onDelete}
              className="grid size-7 place-items-center rounded-md text-destructive/70 hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {canEdit ? (
        <textarea
          value={definicion}
          onChange={(e) => { setDefinicion(e.target.value); mark(); }}
          rows={2}
          placeholder="Definición…"
          className="w-full rounded-md border border-border bg-background px-3 py-2 font-serif text-base leading-relaxed outline-none focus:ring-2 focus:ring-ring/20"
        />
      ) : (
        <p className="whitespace-pre-wrap font-serif text-base leading-relaxed">
          {definicion?.trim() ? definicion : <span className="italic text-muted-foreground">Sin definición.</span>}
        </p>
      )}

      {canEdit ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-xs">
            <span className="text-muted-foreground">Marca gramatical</span>
            <select value={marcaId} onChange={(e) => { setMarcaId(e.target.value); mark(); }}
              className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm">
              <option value="">—</option>
              {marcas.map((m) => <option key={m.id_marca} value={m.id_marca}>{m.marca}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted-foreground">Orden</span>
            <input type="number" value={orden ?? ''}
              onChange={(e) => { setOrden(e.target.value === '' ? null : Number(e.target.value)); mark(); }}
              className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted-foreground">Compuesto</span>
            {creatingKind === 'compuesto' ? (
              <div className="flex gap-1">
                <input
                  autoFocus
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); handleCreate(); }
                    if (e.key === 'Escape') { setCreatingKind(null); setNewText(''); }
                  }}
                  placeholder="Nombre del compuesto…"
                  disabled={creatingBusy}
                  className="flex-1 rounded-md border border-border bg-card px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring/20"
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleCreate} disabled={creatingBusy || !newText.trim()}>
                  {creatingBusy ? '…' : 'Añadir'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => { setCreatingKind(null); setNewText(''); }} disabled={creatingBusy} title="Cancelar">
                  <X size={12} />
                </Button>
              </div>
            ) : (
              <select value={compuestoId}
                onChange={(e) => {
                  if (e.target.value === '__new__') { setCreatingKind('compuesto'); setNewText(''); }
                  else { setCompuestoId(e.target.value); mark(); }
                }}
                className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm">
                <option value="">—</option>
                {lema.compuestos.map((c) => <option key={c.id_compuesto} value={c.id_compuesto}>{c.compuesto}</option>)}
                <option value="__new__">+ Nuevo compuesto…</option>
              </select>
            )}
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted-foreground">Unidad</span>
            {creatingKind === 'unidad' ? (
              <div className="flex gap-1">
                <input
                  autoFocus
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); handleCreate(); }
                    if (e.key === 'Escape') { setCreatingKind(null); setNewText(''); }
                  }}
                  placeholder="Nombre de la unidad…"
                  disabled={creatingBusy}
                  className="flex-1 rounded-md border border-border bg-card px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-ring/20"
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleCreate} disabled={creatingBusy || !newText.trim()}>
                  {creatingBusy ? '…' : 'Añadir'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => { setCreatingKind(null); setNewText(''); }} disabled={creatingBusy} title="Cancelar">
                  <X size={12} />
                </Button>
              </div>
            ) : (
              <select value={unidadId}
                onChange={(e) => {
                  if (e.target.value === '__new__') { setCreatingKind('unidad'); setNewText(''); }
                  else { setUnidadId(e.target.value); mark(); }
                }}
                className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm">
                <option value="">—</option>
                {lema.unidades.map((u) => <option key={u.id_unidad} value={u.id_unidad}>{u.unidad}</option>)}
                <option value="__new__">+ Nueva unidad…</option>
              </select>
            )}
          </label>
          <label className="space-y-1 text-xs sm:col-span-2">
            <span className="text-muted-foreground">Pregunta</span>
            <PreguntaSelector value={pregunta} onChange={(v) => { setPregunta(v); mark(); }} canEdit={canEdit} />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted-foreground">Observación</span>
            <input type="text" value={observacion}
              onChange={(e) => { setObservacion(e.target.value); mark(); }}
              className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm" />
          </label>
          <label className="space-y-1 text-xs">
            <span className="text-muted-foreground">Respuesta</span>
            <input type="text" value={respuesta}
              onChange={(e) => { setRespuesta(e.target.value); mark(); }}
              className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-sm" />
          </label>
        </div>
      ) : (
        <dl className="grid gap-2 sm:grid-cols-2 text-sm">
          <div><dt className="text-xs text-muted-foreground">Marca gramatical</dt>
            <dd>{marcas.find((m) => String(m.id_marca) === String(marcaId))?.marca || '—'}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Orden</dt>
            <dd>{orden ?? '—'}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Compuesto</dt>
            <dd>{lema.compuestos.find((c) => String(c.id_compuesto) === String(compuestoId))?.compuesto || '—'}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Unidad</dt>
            <dd>{lema.unidades.find((u) => String(u.id_unidad) === String(unidadId))?.unidad || '—'}</dd></div>
          <div className="sm:col-span-2"><dt className="text-xs text-muted-foreground">Pregunta</dt>
            <dd>{pregunta?.pregunta || '—'}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Observación</dt>
            <dd>{observacion || '—'}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Respuesta</dt>
            <dd>{respuesta || '—'}</dd></div>
        </dl>
      )}

      {canEdit && (
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={noMostrar}
            onChange={(e) => { setNoMostrar(e.target.checked); mark(); }}
          />
          No mostrar en listados públicos
        </label>
      )}

      <div className="space-y-2 border-t border-border pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-muted-foreground">Geosinónimos:</span>
          {geos.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
          {geos.map((g) => (
            <Chip key={g.id} onRemove={canEdit ? () => removeMn('geosinonimo', g.id) : undefined}>
              {g.texto}
            </Chip>
          ))}
          {canEdit && (
            creatingKind === 'geosinonimo' ? (
              <div className="flex gap-1">
                <input
                  autoFocus
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); handleCreate(); }
                    if (e.key === 'Escape') { setCreatingKind(null); setNewText(''); }
                  }}
                  placeholder="Nuevo geosinónimo…"
                  disabled={creatingBusy}
                  className="w-40 rounded-md border border-border bg-card px-1.5 py-0.5 text-xs outline-none focus:ring-2 focus:ring-ring/20"
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleCreate} disabled={creatingBusy || !newText.trim()}>
                  {creatingBusy ? '…' : 'Añadir'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => { setCreatingKind(null); setNewText(''); }} disabled={creatingBusy} title="Cancelar">
                  <X size={12} />
                </Button>
              </div>
            ) : (
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value === '__new__') { setCreatingKind('geosinonimo'); setNewText(''); }
                  else if (e.target.value) addMn('geosinonimo', e.target.value);
                }}
                className="rounded-md border border-border bg-card px-1.5 py-0.5 text-xs"
              >
                <option value="">+ geo</option>
                {availGeos.map((g) => (
                  <option key={g.id_geosinonimo} value={g.id_geosinonimo}>{g.geosinonimo_texto}</option>
                ))}
                <option value="__new__">+ Nuevo…</option>
              </select>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-muted-foreground">Variantes:</span>
          {vars.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
          {vars.map((v) => (
            <Chip key={v.id} onRemove={canEdit ? () => removeMn('variante', v.id) : undefined}>
              {v.texto}
            </Chip>
          ))}
          {canEdit && (
            creatingKind === 'variante' ? (
              <div className="flex gap-1">
                <input
                  autoFocus
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); handleCreate(); }
                    if (e.key === 'Escape') { setCreatingKind(null); setNewText(''); }
                  }}
                  placeholder="Nueva variante…"
                  disabled={creatingBusy}
                  className="w-40 rounded-md border border-border bg-card px-1.5 py-0.5 text-xs outline-none focus:ring-2 focus:ring-ring/20"
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleCreate} disabled={creatingBusy || !newText.trim()}>
                  {creatingBusy ? '…' : 'Añadir'}
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={() => { setCreatingKind(null); setNewText(''); }} disabled={creatingBusy} title="Cancelar">
                  <X size={12} />
                </Button>
              </div>
            ) : (
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value === '__new__') { setCreatingKind('variante'); setNewText(''); }
                  else if (e.target.value) addMn('variante', e.target.value);
                }}
                className="rounded-md border border-border bg-card px-1.5 py-0.5 text-xs"
              >
                <option value="">+ var</option>
                {availVars.map((v) => (
                  <option key={v.id_variante} value={v.id_variante}>{v.variantes_texto}</option>
                ))}
                <option value="__new__">+ Nuevo…</option>
              </select>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-semibold text-muted-foreground">Localidades ({locs.length}):</span>
          {locs.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
          {locs.slice(0, 12).map((l) => (
            <Chip key={l.id} onRemove={canEdit ? () => removeMn('localidad', l.id) : undefined}>
              {l.nombre ?? `#${l.id}`}
            </Chip>
          ))}
          {locs.length > 12 && <span className="text-xs text-muted-foreground">… +{locs.length - 12}</span>}
          {canEdit && availLocs.length > 0 && (
            <select
              value=""
              onChange={(e) => addMn('localidad', e.target.value)}
              className="rounded-md border border-border bg-card px-1.5 py-0.5 text-xs max-w-[200px]"
            >
              <option value="">+ localidad</option>
              {availLocs.map((l) => (
                <option key={l.id} value={l.id}>{l.nombre}</option>
              ))}
            </select>
          )}
        </div>
      </div>
    </article>
  );
}

function HijoSection({
  label, items, getId, getText, canEdit, onAdd, onRemove,
}: {
  label: string;
  items: any[];
  getId: (item: any) => string;
  getText: (item: any) => string | null;
  canEdit: boolean;
  onAdd: (text: string) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}) {
  const [nuevo, setNuevo] = useState('');
  const [adding, setAdding] = useState(false);

  async function add() {
    const t = nuevo.trim();
    if (!t) return;
    setAdding(true);
    try {
      await onAdd(t);
      setNuevo('');
    } finally {
      setAdding(false);
    }
  }

  return (
    <section>
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label} ({items.length})
      </h2>
      <div className="flex flex-wrap items-center gap-1.5">
        {items.length === 0 && <span className="text-xs text-muted-foreground">—</span>}
        {items.map((it) => {
          const id = getId(it);
          return (
            <Chip key={id} onRemove={canEdit ? () => onRemove(id) : undefined}>
              {getText(it) ?? '—'}
            </Chip>
          );
        })}
      </div>
      {canEdit && (
        <div className="mt-2 flex items-center gap-2">
          <input
            value={nuevo}
            onChange={(e) => setNuevo(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
            placeholder={`Añadir ${label.toLowerCase()}…`}
            className="w-64 rounded-md border border-border bg-card px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
          <Button variant="outline" size="sm" onClick={add} disabled={adding || !nuevo.trim()}>
            <Plus size={12} /> Añadir
          </Button>
        </div>
      )}
    </section>
  );
}

export function DigecuLemaPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id;
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === 'admin' || user?.role === 'editor';
  const [editing, setEditing] = useState(isNew);
  const showEditor = canEdit && editing;

  const [ficha, setFicha] = useState<LemaFicha | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [error, setError] = useState<string | null>(null);
  const [marcas, setMarcas] = useState<{ id_marca: string; marca: string | null; descripcion: string | null }[]>([]);
  const [localidades, setLocalidades] = useState<{ id: string; nombre: string | null; provinciaId: string | null }[]>([]);

  // Lema fields (edit)
  const [lemaTxt, setLemaTxt] = useState('');
  const [exclam, setExclam] = useState(false);
  const [savingLema, setSavingLema] = useState(false);
  const [lemaDirty, setLemaDirty] = useState(false);

  useEffect(() => {
    listDigecuMarcas().then(setMarcas).catch(() => {});
    listDigecuLocalidades().then(setLocalidades).catch(() => {});
  }, []);

  useEffect(() => {
    if (isNew) { setFicha(null); setLoading(false); return; }
    let cancelled = false;
    setLoading(true); setError(null);
    getLemaFicha(id!)
      .then((f) => {
        if (cancelled) return;
        setFicha(f);
        setLemaTxt(f.lema.lema ?? '');
        setExclam(!!f.lema.exclamacion);
        setLemaDirty(false);
      })
      .catch((e) => { if (!cancelled) setError(e?.message ?? 'Error'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, isNew]);

  async function saveLema() {
    if (isNew) {
      if (!lemaTxt.trim()) return;
      setSavingLema(true);
      try {
        const created = await createDigecuLema({ lema: lemaTxt.trim(), exclamacion: exclam });
        toast.success('Lema creado');
        navigate(`/digecu/${created.id_lema}`, { replace: true });
      } catch (e: any) {
        toast.error(e?.message ?? 'No se pudo crear');
      } finally { setSavingLema(false); }
      return;
    }
    setSavingLema(true);
    try {
      const upd = await updateDigecuLema(id!, { lema: lemaTxt.trim(), exclamacion: exclam });
      setFicha((f) => f ? { ...f, lema: { ...f.lema, lema: upd.lema, exclamacion: upd.exclamacion } } : f);
      setLemaDirty(false);
      toast.success('Lema actualizado');
    } catch (e: any) {
      toast.error(e?.message ?? 'No se pudo guardar');
    } finally { setSavingLema(false); }
  }

  async function removeLema() {
    if (isNew || !ficha) return;
    if (!confirm('¿Eliminar este lema con todas sus definiciones, compuestos, variantes, geosinónimos y unidades?')) return;
    try {
      await deleteDigecuLema(id!);
      toast.success('Lema eliminado');
      navigate('/digecu');
    } catch (e: any) {
      toast.error(e?.message ?? 'No se pudo eliminar');
    }
  }

  async function addDefinicion() {
    if (!ficha) return;
    try {
      const created = await createDigecuDefinicion(ficha.lema.id_lema, { orden: ficha.definiciones.length + 1 });
      setFicha({
        ...ficha,
        definiciones: [...ficha.definiciones, {
          id: created.id_definicion,
          definicion: null, observacion: null, orden: created.orden ?? null,
          respuesta: null, noMostrar: null,
          marca: null, compuesto: null, unidad: null, pregunta: null, referenciaLema: null,
          geosinonimos: [], variantes: [], localidades: [],
        } as DefinicionFicha],
      });
    } catch (e: any) { toast.error(e?.message ?? 'Error'); }
  }

  async function removeDefinicion(defId: string) {
    if (!ficha) return;
    if (!confirm('¿Eliminar esta definición?')) return;
    try {
      await deleteDigecuDefinicion(defId);
      setFicha({ ...ficha, definiciones: ficha.definiciones.filter((d) => d.id !== defId) });
      toast.success('Definición eliminada');
    } catch (e: any) { toast.error(e?.message ?? 'Error'); }
  }

  async function addHijo(kind: HijoKind, text: string): Promise<any | null> {
    if (!ficha) return null;
    const bodyMap: Record<HijoKind, Record<string, string>> = {
      compuesto: { compuesto: text },
      variante: { variantes_texto: text },
      geosinonimo: { geosinonimo_texto: text },
      unidad: { unidad: text },
    };
    try {
      const created = await createDigecuHijo(kind, ficha.lema.id_lema, bodyMap[kind]);
      const arrKey: Record<HijoKind, keyof LemaFicha> = {
        compuesto: 'compuestos',
        variante: 'variantes',
        geosinonimo: 'geosinonimos',
        unidad: 'unidades',
      };
      setFicha({ ...ficha, [arrKey[kind]]: [...(ficha[arrKey[kind]] as any[]), created] } as LemaFicha);
      return created;
    } catch (e: any) { toast.error(e?.message ?? 'Error'); return null; }
  }

  async function removeHijo(kind: HijoKind, hijoId: string) {
    if (!ficha) return;
    try {
      await deleteDigecuHijo(kind, hijoId);
      const arrKey: Record<HijoKind, keyof LemaFicha> = {
        compuesto: 'compuestos',
        variante: 'variantes',
        geosinonimo: 'geosinonimos',
        unidad: 'unidades',
      };
      setFicha({ ...ficha, [arrKey[kind]]: (ficha[arrKey[kind]] as any[]).filter((x: any) => {
        if (kind === 'compuesto') return x.id_compuesto !== hijoId;
        if (kind === 'variante') return x.id_variante !== hijoId;
        if (kind === 'geosinonimo') return x.id_geosinonimo !== hijoId;
        return x.id_unidad !== hijoId;
      }) } as LemaFicha);
    } catch (e: any) { toast.error(e?.message ?? 'Error'); }
  }

  if (error) return <div className="text-sm text-destructive">{error}</div>;
  if (loading) return <p className="text-sm text-muted-foreground">Cargando…</p>;

  // ---- NEW ----
  if (isNew) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Link to="/digecu" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft size={14} /> Volver a DIGECU
        </Link>
        <div className="space-y-4 rounded-xl border border-border bg-card p-6">
          <h1 className="font-serif text-2xl font-semibold">Nuevo lema</h1>
          <input
            autoFocus
            type="text"
            value={lemaTxt}
            onChange={(e) => setLemaTxt(e.target.value)}
            placeholder="Lema…"
            className="w-full rounded-md border border-border bg-background px-3 py-2 font-serif text-2xl focus:outline-none focus:ring-2 focus:ring-ring/20"
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={exclam} onChange={(e) => setExclam(e.target.checked)} />
            Exclamación
          </label>
          <div className="flex gap-2">
            <Button onClick={saveLema} disabled={savingLema || !lemaTxt.trim()}>
              <Save size={14} /> {savingLema ? 'Creando…' : 'Crear lema'}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!ficha) return null;

  // ---- EDIT ----
  return (
    <div className="space-y-8 animate-fade-in">
      <Link to="/digecu" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ChevronLeft size={14} /> Volver a DIGECU
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1 min-w-0 space-y-2">
          {showEditor ? (
            <input
              type="text"
              value={lemaTxt}
              onChange={(e) => { setLemaTxt(e.target.value); setLemaDirty(true); }}
              className="w-full bg-transparent font-serif text-4xl font-semibold tracking-tight border-b border-transparent focus:border-border focus:outline-none"
            />
          ) : (
            <h1 className="font-serif text-4xl font-semibold tracking-tight">
              {lemaTxt || <em className="text-muted-foreground">—</em>}
            </h1>
          )}
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span>id {ficha.lema.id_lema}</span>
            {showEditor ? (
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={exclam} onChange={(e) => { setExclam(e.target.checked); setLemaDirty(true); }} />
                exclamación
              </label>
            ) : exclam && <span className="text-xs">exclamación</span>}
          </div>
        </div>
        {canEdit && !editing && (
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            <Pencil size={14} /> Editar
          </Button>
        )}
        {showEditor && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={saveLema} disabled={savingLema || !lemaDirty}>
              <Save size={14} /> {savingLema ? 'Guardando…' : 'Guardar lema'}
            </Button>
            <Button variant="outline" size="sm" onClick={removeLema}>
              <Trash2 size={14} /> Eliminar
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEditing(false)}>
              <X size={14} /> Salir de edición
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold">
            Definiciones{' '}
            <span className="text-sm font-normal text-muted-foreground">({ficha.definiciones.length})</span>
          </h2>
          {showEditor && (
            <Button variant="secondary" size="sm" onClick={addDefinicion}>
              <Plus size={14} /> Nueva definición
            </Button>
          )}
        </div>

        {ficha.definiciones.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Este lema aún no tiene definiciones.
          </div>
        )}

        <div className="space-y-4">
          {ficha.definiciones.map((d) => (
            <DefinicionCard
              key={d.id}
              def={d}
              lema={ficha}
              marcas={marcas}
              localidades={localidades}
              canEdit={showEditor}
              onSaved={(updated) => setFicha((f) => f ? {
                ...f, definiciones: f.definiciones.map((x) => x.id === updated.id ? updated : x),
              } : f)}
              onDelete={() => removeDefinicion(d.id)}
              onCreateHijo={addHijo}
            />
          ))}
        </div>
      </div>

      <div className="space-y-6 border-t border-border pt-6">
        <HijoSection
          label="Compuestos"
          items={ficha.compuestos}
          getId={(x) => x.id_compuesto}
          getText={(x) => x.compuesto}
          canEdit={showEditor}
          onAdd={(t) => addHijo('compuesto', t)}
          onRemove={(id) => removeHijo('compuesto', id)}
        />
        <HijoSection
          label="Variantes"
          items={ficha.variantes}
          getId={(x) => x.id_variante}
          getText={(x) => x.variantes_texto}
          canEdit={showEditor}
          onAdd={(t) => addHijo('variante', t)}
          onRemove={(id) => removeHijo('variante', id)}
        />
        <HijoSection
          label="Geosinónimos"
          items={ficha.geosinonimos}
          getId={(x) => x.id_geosinonimo}
          getText={(x) => x.geosinonimo_texto}
          canEdit={showEditor}
          onAdd={(t) => addHijo('geosinonimo', t)}
          onRemove={(id) => removeHijo('geosinonimo', id)}
        />
        <HijoSection
          label="Unidades fraseológicas"
          items={ficha.unidades}
          getId={(x) => x.id_unidad}
          getText={(x) => x.unidad}
          canEdit={showEditor}
          onAdd={(t) => addHijo('unidad', t)}
          onRemove={(id) => removeHijo('unidad', id)}
        />
      </div>

      <AtlasRespuestasSection lemaId={ficha.lema.id_lema} />
    </div>
  );
}

function AtlasRespuestasSection({ lemaId }: { lemaId: string | number }) {
  const [data, setData] = useState<AtlasRespuestasForLema | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getAtlasRespuestasForLema(lemaId)
      .then((r) => { if (!cancelled) setData(r); })
      .catch(() => { if (!cancelled) setData(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [lemaId]);

  if (loading || !data || data.total === 0) return null;

  return (
    <div className="space-y-4 border-t border-border pt-6">
      <div>
        <h2 className="font-serif text-xl font-semibold">
          Respuestas de encuesta en el Atlas{' '}
          <span className="text-sm font-normal text-muted-foreground">({data.total})</span>
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Respuestas de los informantes del Atlas Lingüístico a las preguntas asociadas a este lema.
        </p>
      </div>
      <ul className="space-y-2">
        {data.preguntas.map((p) => (
          <li key={p.idPregunta}>
            <Link
              to={`/atlas/preguntas/${p.idPregunta}/respuestas`}
              state={{ preguntaText: p.pregunta }}
              className="flex items-start gap-3 rounded-md border border-border bg-card p-3 text-sm transition hover:border-primary/40"
            >
              <div className="min-w-0 flex-1">
                <div className="font-medium">{p.pregunta ?? `Pregunta #${p.idPregunta}`}</div>
                <div className="mt-0.5 text-xs text-muted-foreground">
                  Pregunta #{p.idPregunta} · {p.total} respuesta{p.total === 1 ? '' : 's'}
                </div>
              </div>
              <span className="text-xs font-medium text-primary">Ver →</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
