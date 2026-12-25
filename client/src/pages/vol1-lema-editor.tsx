import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useAuthStore } from '@/stores/auth.store';
import { toast } from 'sonner';
import {
  createVol1Definicion, createVol1Lema, deleteVol1Definicion, deleteVol1Lema,
  getVol1Lema, listVol1Marcas, updateVol1Definicion, updateVol1Lema,
  type Vol1DefinicionItem, type Vol1LemaDetail, type Vol1Marca,
} from '@/features/vol1/api';
import { Vol1MarksStyle } from '@/features/vol1/marks-css';

function defaultTextForMark(m: Vol1Marca): string {
  const opts = (m.opciones_data || '').split('||').filter(Boolean);
  return opts[0] || m.css_class || m.nombre || '';
}

function MarksToolbar({ marcas, onInsert }: {
  marcas: Vol1Marca[];
  onInsert: (m: Vol1Marca) => void;
}) {
  if (marcas.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-muted/30 p-2">
      <span className="text-xs text-muted-foreground">Insertar marca:</span>
      <select
        value=""
        onChange={(e) => {
          const m = marcas.find((x) => x.css_class === e.target.value);
          if (m) onInsert(m);
          e.currentTarget.value = '';
        }}
        className="rounded-md border border-border bg-card px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-ring/20"
      >
        <option value="">Selecciona una marca…</option>
        {marcas.map((m) => (
          <option key={m.id_marca} value={m.css_class}>
            {m.nombre || m.css_class}
          </option>
        ))}
      </select>
    </div>
  );
}

function DefinicionEditorCard({ def, marcas, canEdit, onSaved, onDelete }: {
  def: Vol1DefinicionItem;
  marcas: Vol1Marca[];
  canEdit: boolean;
  onSaved: (updated: Vol1DefinicionItem) => void;
  onDelete: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = def.definition_html;
    setDirty(false);
  }, [def.id, def.definition_html]);

  function insertMark(marca: Vol1Marca) {
    if (!canEdit) return;
    const el = ref.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!el.contains(range.commonAncestorContainer)) return;
    const text = range.toString();
    const span = document.createElement('span');
    span.className = `mark-${marca.css_class}`;
    span.dataset.mark = marca.css_class;
    span.textContent = text || defaultTextForMark(marca);
    range.deleteContents();
    range.insertNode(span);
    range.setStartAfter(span);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    setDirty(true);
  }

  async function handleSave() {
    if (!ref.current) return;
    setSaving(true);
    try {
      const updated = await updateVol1Definicion(def.id, {
        definition_html: ref.current.innerHTML,
      });
      onSaved(updated);
      setDirty(false);
      toast.success('Definición guardada');
    } catch (e: any) {
      toast.error(e?.message ?? 'No se pudo guardar');
    } finally {
      setSaving(false);
    }
  }

  return (
    <article className="space-y-3 rounded-xl border border-border bg-card p-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <span className="grid size-6 place-items-center rounded-full bg-muted text-[11px]">
            {def.sense_number}
          </span>
          Acepción
        </div>
        {canEdit && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSave}
              disabled={!dirty || saving}
            >
              <Save size={12} /> {saving ? 'Guardando…' : 'Guardar'}
            </Button>
            <button
              onClick={onDelete}
              title="Eliminar definición"
              className="grid size-7 place-items-center rounded-md text-destructive/70 transition hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {canEdit && <MarksToolbar marcas={marcas} onInsert={insertMark} />}

      {canEdit ? (
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          onInput={() => setDirty(true)}
          className="min-h-[60px] rounded-md border border-border bg-background p-3 font-serif text-lg leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring/20"
        />
      ) : (
        <div
          className="font-serif text-lg leading-relaxed"
          dangerouslySetInnerHTML={{ __html: def.definition_html || '<em class="text-muted-foreground">Sin definición.</em>' }}
        />
      )}
    </article>
  );
}

export function Vol1LemaEditorPage() {
  const { id: sourceId, lemaId } = useParams<{ id: string; lemaId: string }>();
  const isNew = lemaId === 'new';
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const canEdit = user?.role === 'admin' || user?.role === 'editor';

  const [data, setData] = useState<Vol1LemaDetail | null>(null);
  const [marcas, setMarcas] = useState<Vol1Marca[]>([]);
  const [loading, setLoading] = useState(!isNew);

  const [texto, setTexto] = useState('');
  const [orden, setOrden] = useState<number>(0);
  const [savingLema, setSavingLema] = useState(false);

  useEffect(() => { listVol1Marcas().then(setMarcas).catch(() => {}); }, []);

  useEffect(() => {
    if (isNew || !lemaId) { setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    getVol1Lema(lemaId)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setTexto(d.lema.texto);
        setOrden(d.lema.orden);
      })
      .catch(() => { if (!cancelled) setData(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [lemaId, isNew]);

  async function saveLema() {
    if (!sourceId) return;
    setSavingLema(true);
    try {
      if (isNew) {
        const created = await createVol1Lema(sourceId, texto.trim(), orden);
        toast.success('Lema creado');
        navigate(`/tesoro/sources/${sourceId}/lemas/${created.id}`, { replace: true });
      } else if (lemaId) {
        await updateVol1Lema(lemaId, { texto: texto.trim(), orden });
        toast.success('Lema actualizado');
        setData((d) => (d ? { ...d, lema: { ...d.lema, texto: texto.trim(), orden } } : d));
      }
    } catch (e: any) {
      toast.error(e?.message ?? 'Error al guardar');
    } finally {
      setSavingLema(false);
    }
  }

  async function addDefinicion() {
    if (!data) return;
    const nextNum = (data.definiciones[data.definiciones.length - 1]?.sense_number ?? 0) + 1;
    try {
      const created = await createVol1Definicion(data.lema.id, nextNum, '');
      setData({ ...data, definiciones: [...data.definiciones, created] });
    } catch (e: any) {
      toast.error(e?.message ?? 'No se pudo crear la definición');
    }
  }

  async function removeDefinicion(defId: string) {
    try {
      await deleteVol1Definicion(defId);
      setData((d) => (d ? { ...d, definiciones: d.definiciones.filter((x) => x.id !== defId) } : d));
      toast.success('Definición eliminada');
    } catch (e: any) {
      toast.error(e?.message ?? 'No se pudo eliminar');
    }
  }

  async function removeLema() {
    if (!lemaId) return;
    if (!confirm('¿Eliminar este lema y todas sus definiciones?')) return;
    try {
      await deleteVol1Lema(lemaId);
      toast.success('Lema eliminado');
      navigate(`/tesoro/sources/${sourceId}`);
    } catch (e: any) {
      toast.error(e?.message ?? 'No se pudo eliminar');
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!isNew && !data) return <p className="text-sm text-destructive">Lema no encontrado.</p>;

  return (
    <div className="space-y-8 animate-fade-in">
      <Vol1MarksStyle />

      <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link to={`/tesoro/sources/${sourceId}`} className="hover:text-foreground">
          ← {data?.lema.source_title ?? 'Volver a la lista'}
        </Link>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2 flex-1 min-w-0">
          {canEdit ? (
            <input
              type="text"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Lema"
              className="w-full bg-transparent font-serif text-4xl font-semibold tracking-tight border-b border-transparent focus:border-border focus:outline-none"
            />
          ) : (
            <h1 className="font-serif text-4xl font-semibold tracking-tight">
              {texto || <em className="text-muted-foreground">—</em>}
            </h1>
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {canEdit ? (
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                orden:
                <input
                  type="number"
                  value={orden}
                  onChange={(e) => setOrden(Number(e.target.value) || 0)}
                  className="w-20 rounded-md border border-border bg-card px-2 py-0.5 text-xs focus:outline-none focus:ring-2 focus:ring-ring/20"
                />
              </label>
            ) : (
              <span className="font-mono text-xs text-muted-foreground">orden {orden}</span>
            )}
          </div>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={saveLema}
              disabled={savingLema || !texto.trim()}
            >
              <Save size={14} /> {isNew ? 'Crear lema' : 'Guardar lema'}
            </Button>
            {!isNew && (
              <Button variant="outline" size="sm" onClick={removeLema}>
                <Trash2 size={14} /> Eliminar
              </Button>
            )}
          </div>
        )}
      </div>

      {!isNew && data && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold">
              Definiciones{' '}
              <span className="text-sm font-normal text-muted-foreground">
                ({data.definiciones.length})
              </span>
            </h2>
            {canEdit && (
              <Button variant="secondary" size="sm" onClick={addDefinicion}>
                <Plus size={14} /> Nueva definición
              </Button>
            )}
          </div>

          {data.definiciones.length === 0 && (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              Este lema aún no tiene definiciones.
            </div>
          )}

          <div className="space-y-4">
            {data.definiciones.map((d) => (
              <DefinicionEditorCard
                key={d.id}
                def={d}
                marcas={marcas}
                canEdit={canEdit}
                onSaved={(updated) => {
                  setData((prev) => prev ? {
                    ...prev,
                    definiciones: prev.definiciones.map((x) => x.id === updated.id ? updated : x),
                  } : prev);
                }}
                onDelete={() => removeDefinicion(d.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
