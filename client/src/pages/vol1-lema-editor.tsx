import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Pencil, Plus, Save, Trash2, X } from 'lucide-react';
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

function hasAbbrev(m: Vol1Marca): boolean {
  return !!(m.opciones_data && m.opciones_data.split('||').filter(Boolean).length > 0);
}

function isWhiteBlackOrTransparent(val: string): boolean {
  const v = val.trim().toLowerCase();
  if (!v) return true;
  if (['transparent', 'black', 'white', 'inherit', 'initial', 'unset', 'none', 'currentcolor'].includes(v)) return true;

  if (v.startsWith('#')) {
    const h = v.slice(1);
    let r = 0, g = 0, b = 0;
    if (h.length === 3 || h.length === 4) {
      r = parseInt(h[0] + h[0], 16);
      g = parseInt(h[1] + h[1], 16);
      b = parseInt(h[2] + h[2], 16);
    } else if (h.length === 6 || h.length === 8) {
      r = parseInt(h.slice(0, 2), 16);
      g = parseInt(h.slice(2, 4), 16);
      b = parseInt(h.slice(4, 6), 16);
    } else {
      return false;
    }
    return (r < 16 && g < 16 && b < 16) || (r > 240 && g > 240 && b > 240);
  }

  const rgb = v.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/);
  if (rgb) {
    const r = Number(rgb[1]), g = Number(rgb[2]), b = Number(rgb[3]);
    const alpha = rgb[4] !== undefined ? Number(rgb[4]) : 1;
    if (alpha === 0) return true;
    return (r < 16 && g < 16 && b < 16) || (r > 240 && g > 240 && b > 240);
  }

  const hsl = v.match(/^hsla?\(\s*(\d+)\s*,\s*\d+%\s*,\s*(\d+)%(?:\s*,\s*([0-9.]+))?\s*\)$/);
  if (hsl) {
    const l = Number(hsl[2]);
    const alpha = hsl[3] !== undefined ? Number(hsl[3]) : 1;
    return alpha === 0 || l <= 5 || l >= 95;
  }
  return false;
}

function marcaHasVisibleColor(m: Vol1Marca): boolean {
  const s = m.styles || '';
  const colorMatch = s.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
  if (colorMatch && !isWhiteBlackOrTransparent(colorMatch[1])) return true;
  const bgMatch = s.match(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/i);
  if (bgMatch && !isWhiteBlackOrTransparent(bgMatch[1])) return true;
  return false;
}

function marcaHasFormat(m: Vol1Marca): boolean {
  const s = m.styles || '';
  return /(?:^|;)\s*(?:font-weight|font-style|text-decoration)\s*:/i.test(s);
}

function sortMarcas(a: Vol1Marca, b: Vol1Marca): number {
  return (a.nombre || a.css_class || '').localeCompare(b.nombre || b.css_class || '', 'es');
}

function unwrapNode(node: Node): boolean {
  const parent = node.parentNode;
  if (!parent) return false;
  const text = node.textContent ?? '';
  const textNode = document.createTextNode(text);
  parent.replaceChild(textNode, node);
  return !node.parentNode;
}

function MarksToolbar({
  marcas,
  onInsert,
}: {
  marcas: Vol1Marca[];
  onInsert: (m: Vol1Marca) => void;
}) {
  if (marcas.length === 0) return null;
  const conColor = marcas.filter(marcaHasVisibleColor).sort(sortMarcas);
  const conFormato = marcas.filter((m) => !marcaHasVisibleColor(m) && marcaHasFormat(m)).sort(sortMarcas);
  const sinEstilo = marcas.filter((m) => !marcaHasVisibleColor(m) && !marcaHasFormat(m)).sort(sortMarcas);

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
        {conColor.length > 0 && (
          <optgroup label="Con color">
            {conColor.map((m) => (
              <option key={m.id_marca} value={m.css_class}>{m.nombre || m.css_class}</option>
            ))}
          </optgroup>
        )}
        {conFormato.length > 0 && (
          <optgroup label="Con formato">
            {conFormato.map((m) => (
              <option key={m.id_marca} value={m.css_class}>{m.nombre || m.css_class}</option>
            ))}
          </optgroup>
        )}
        {sinEstilo.length > 0 && (
          <optgroup label="Sin estilo">
            {sinEstilo.map((m) => (
              <option key={m.id_marca} value={m.css_class}>{m.nombre || m.css_class}</option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );
}

interface MarkItem {
  el: HTMLSpanElement;
  cssClass: string;
  nombre: string;
  text: string;
}

function DefinicionEditorCard({ def, marcas, showEditor, onSaved, onDelete }: {
  def: Vol1DefinicionItem;
  marcas: Vol1Marca[];
  showEditor: boolean;
  onSaved: (updated: Vol1DefinicionItem) => void;
  onDelete: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [marksList, setMarksList] = useState<MarkItem[]>([]);

  const refreshMarks = () => {
    const el = ref.current;
    if (!el) { setMarksList([]); return; }
    const spans = Array.from(el.querySelectorAll<HTMLSpanElement>('span[class*="mark-"]'));
    setMarksList(spans.map((sp) => {
      const cssClass = sp.dataset.mark || (sp.className.match(/mark-(\S+)/) || [])[1] || '';
      const marca = marcas.find((m) => m.css_class === cssClass);
      return {
        el: sp,
        cssClass,
        nombre: marca?.nombre || cssClass,
        text: (sp.textContent || '').trim(),
      };
    }));
  };

  useEffect(() => {
    if (ref.current) ref.current.innerHTML = def.definition_html;
    setDirty(false);
    refreshMarks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [def.id, def.definition_html, showEditor]);

  useEffect(() => {
    refreshMarks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marcas]);

  function insertMark(marca: Vol1Marca) {
    if (!showEditor) return;
    const el = ref.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!el.contains(range.commonAncestorContainer)) return;
    const text = range.toString();

    if (!text.trim() && !hasAbbrev(marca)) {
      toast.info(
        `Selecciona primero el texto al que quieres aplicar "${marca.nombre || marca.css_class}"`,
      );
      return;
    }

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
    refreshMarks();
  }

  function removeMark(markEl: HTMLSpanElement) {
    if (!markEl.parentNode) {
      refreshMarks();
      return;
    }

    const cssClass =
      markEl.dataset.mark ||
      (markEl.className.match(/mark-(\S+)/) || [])[1] ||
      '';
    const marca = marcas.find((m) => m.css_class === cssClass);
    const spanText = (markEl.textContent || '').trim();
    const abbrev = marca ? defaultTextForMark(marca).trim() : '';

    // Si el contenido del span == abreviatura de la marca, fue insertada como
    // abreviatura (sin selección) → borrar también el texto ("f.", "var.", etc.)
    const removeTextToo = !!abbrev && spanText === abbrev;

    if (removeTextToo) {
      const next = markEl.nextSibling;
      markEl.remove();
      // Si quedó un espacio al inicio del siguiente nodo, lo comemos
      if (next && next.nodeType === Node.TEXT_NODE) {
        const t = next.textContent || '';
        if (t.startsWith(' ')) next.textContent = t.slice(1);
      }
    } else {
      unwrapNode(markEl);
    }

    setDirty(true);
    refreshMarks();
    ref.current?.focus();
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
      refreshMarks();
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
        {showEditor && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleSave} disabled={!dirty || saving}>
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

      {showEditor && <MarksToolbar marcas={marcas} onInsert={insertMark} />}

      {showEditor && marksList.length > 0 && (
        <div className="rounded-md border border-border bg-muted/30 p-2">
          <div className="mb-1.5 text-xs font-medium text-muted-foreground">
            Marcas en esta definición ({marksList.length}) — clic en × para quitar
          </div>
          <div className="flex flex-wrap gap-1.5">
            {marksList.map((m, i) => (
              <span
                key={`${i}-${m.cssClass}-${m.text}`}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2 py-0.5 text-xs"
              >
                <span className={`mark-${m.cssClass}`} data-mark={m.cssClass}>{m.text || '(vacío)'}</span>
                <span className="text-muted-foreground">({m.nombre})</span>
                <button
                  type="button"
                  onClick={() => removeMark(m.el)}
                  className="ml-0.5 grid size-3.5 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  title="Quitar marca"
                >×</button>
              </span>
            ))}
          </div>
        </div>
      )}

      {showEditor ? (
        <div
          ref={ref}
          contentEditable
          suppressContentEditableWarning
          onInput={() => { setDirty(true); refreshMarks(); }}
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
  const [editing, setEditing] = useState(isNew);
  const showEditor = canEdit && editing;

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
          {showEditor ? (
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
        {canEdit && !editing && (
          <Button variant="secondary" size="sm" onClick={() => setEditing(true)}>
            <Pencil size={14} /> Editar
          </Button>
        )}
        {showEditor && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={saveLema} disabled={savingLema || !texto.trim()}>
              <Save size={14} /> {isNew ? 'Crear lema' : 'Guardar lema'}
            </Button>
            {!isNew && (
              <Button variant="outline" size="sm" onClick={removeLema}>
                <Trash2 size={14} /> Eliminar
              </Button>
            )}
            {!isNew && (
              <Button variant="outline" size="sm" onClick={() => setEditing(false)}>
                <X size={14} /> Salir de edición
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
            {showEditor && (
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
                showEditor={showEditor}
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
