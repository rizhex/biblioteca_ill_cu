import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle, Check, CornerDownRight, Loader2, Plus, Save, Trash2, X,
} from 'lucide-react';
import { Button, Card, Field, Input, Select, Textarea } from '@/components/ui/primitives';
import {
  useCatalogs, useCreateGeographicUsage, useCreateSemanticCategory,
  useCreateCrossReference, useCreateHeadword, useCreateSense,
  useDeleteCrossReference, useDeleteEntry, useDeleteHeadword, useDeleteSense,
  useEntry, useSource, useUpdateEntry, useUpdateHeadword, useUpdateSense,
} from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';
import type { HeadwordDto, SenseDto } from '@/features/lexicon/types';
import type { CreateSenseDto } from '@/features/lexicon/api';

export function EntryEditPage() {
  const { id } = useParams<{ id: string }>();
  const { data: entry, isLoading } = useEntry(id);
  const { data: source } = useSource(entry?.sourceId);
  const user = useAuthStore((s) => s.user);

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!entry) return <p className="text-sm text-destructive">Entrada no encontrada.</p>;

  const canEdit = user && source && (user.role === 'admin' || source.assignedEditorId === user.id);
  if (!canEdit) {
    return <Card><p className="text-sm text-destructive">No tienes permiso para editar esta entrada.</p></Card>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground flex-wrap">
          <Link to={`/tesoro/entries/${entry.id}`} className="hover:text-foreground">
            ← Volver a la entrada
          </Link>
          {entry.parentHeadword && entry.parentId && (
            <>
              <span>/</span>
              <Link to={`/tesoro/entries/${entry.parentId}`} className="hover:text-foreground">
                {entry.parentHeadword}
              </Link>
            </>
          )}
        </nav>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
          Editar: {entry.headwords.map((h) => h.displayForm).join(', ') || '—'}
        </h1>
        <p className="text-sm text-muted-foreground mt-1 flex flex-wrap items-center gap-2">
          {entry.parentId && (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
              <CornerDownRight size={10} /> sub-entrada
            </span>
          )}
          Diccionario:{' '}
          <Link to={`/tesoro/sources/${entry.sourceId}`} className="hover:underline">
            {source?.title ?? source?.fileName}
          </Link>
        </p>
      </div>

      <EntryInfoSection entryId={entry.id} infoText={entry.infoText} />
      <HeadwordsSection entryId={entry.id} headwords={entry.headwords} />
      <SensesSection entryId={entry.id} senses={entry.senses} />
      <DangerZone entryId={entry.id} sourceId={entry.sourceId} isChild={!!entry.parentId} />
    </div>
  );
}

function EntryInfoSection({ entryId, infoText }: { entryId: string; infoText: string | null }) {
  const [value, setValue] = useState(infoText ?? '');
  const update = useUpdateEntry(entryId);

  return (
    <Card>
      <h2 className="font-serif text-xl font-semibold">Información general</h2>
      <div className="mt-3 space-y-3">
        <Field label="Info / notas de la entrada">
          <Textarea rows={2} value={value} onChange={(e) => setValue(e.target.value)} />
        </Field>
        <div className="flex justify-end">
          <Button onClick={() => update.mutate({ infoText: value || null })} disabled={update.isPending}>
            {update.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Guardar
          </Button>
        </div>
      </div>
    </Card>
  );
}

function HeadwordsSection({ entryId, headwords }: { entryId: string; headwords: HeadwordDto[] }) {
  return (
    <Card>
      <h2 className="font-serif text-xl font-semibold">Lemas (headwords)</h2>
      <div className="mt-3 space-y-3">
        {headwords.map((hw) => (
          <HeadwordRow key={hw.id} entryId={entryId} headword={hw} />
        ))}
        <NewHeadwordRow entryId={entryId} nextPosition={headwords.length} />
      </div>
    </Card>
  );
}

function HeadwordRow({ entryId, headword }: { entryId: string; headword: HeadwordDto }) {
  const [display, setDisplay] = useState(headword.displayForm);
  const [reg, setReg] = useState(headword.regForm ?? '');
  const update = useUpdateHeadword(entryId);
  const del = useDeleteHeadword(entryId);

  const dirty = display !== headword.displayForm || (reg || '') !== (headword.regForm ?? '');

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-border p-2">
      <Input value={display} onChange={(e) => setDisplay(e.target.value)} className="flex-1 min-w-[150px]" placeholder="Lema" />
      <Input value={reg} onChange={(e) => setReg(e.target.value)} className="w-40" placeholder="reg (opcional)" />
      <Button
        size="sm"
        variant="outline"
        disabled={!dirty || update.isPending}
        onClick={() => update.mutate({ id: headword.id, dto: { displayForm: display, regForm: reg || null } })}
      >
        {update.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => { if (confirm(`¿Borrar el lema "${headword.displayForm}"?`)) del.mutate(headword.id); }}
        disabled={del.isPending}
      >
        <Trash2 size={14} />
      </Button>
    </div>
  );
}

function NewHeadwordRow({ entryId, nextPosition }: { entryId: string; nextPosition: number }) {
  const [display, setDisplay] = useState('');
  const [reg, setReg] = useState('');
  const create = useCreateHeadword(entryId);

  function add() {
    if (!display.trim()) return;
    create.mutate(
      { displayForm: display.trim(), regForm: reg.trim() || undefined, position: nextPosition },
      { onSuccess: () => { setDisplay(''); setReg(''); } },
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-dashed border-border p-2 bg-muted/20">
      <Input value={display} onChange={(e) => setDisplay(e.target.value)} className="flex-1 min-w-[150px]" placeholder="Nuevo lema…" />
      <Input value={reg} onChange={(e) => setReg(e.target.value)} className="w-40" placeholder="reg (opcional)" />
      <Button size="sm" onClick={add} disabled={!display.trim() || create.isPending}>
        {create.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
        Añadir
      </Button>
    </div>
  );
}

function SensesSection({ entryId, senses }: { entryId: string; senses: SenseDto[] }) {
  const nextNumber = senses.length > 0 ? Math.max(...senses.map((s) => s.senseNumber)) + 1 : 1;
  return (
    <Card>
      <h2 className="font-serif text-xl font-semibold">Acepciones</h2>
      <div className="mt-3 space-y-4">
        {senses.map((sense) => (
          <SenseRow key={sense.id} entryId={entryId} sense={sense} />
        ))}
        <NewSenseRow entryId={entryId} nextNumber={nextNumber} />
      </div>
    </Card>
  );
}

function SenseRow({ entryId, sense }: { entryId: string; sense: SenseDto }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    senseNumber: sense.senseNumber,
    grammaticalCategory: sense.grammaticalCategory ?? '',
    semanticCategory: sense.semanticCategory ?? '',
    geographicUsage: sense.geographicUsage ?? '',
    definitionText: sense.definitionText ?? '',
    etymology: sense.etymology ?? '',
  });
  const update = useUpdateSense(entryId);
  const del = useDeleteSense(entryId);

  function save() {
    update.mutate({
      id: sense.id,
      dto: {
        senseNumber: form.senseNumber,
        grammaticalCategory: form.grammaticalCategory || null,
        semanticCategory: form.semanticCategory || null,
        geographicUsage: form.geographicUsage || null,
        definitionText: form.definitionText || null,
        etymology: form.etymology || null,
      },
    });
  }

  return (
    <div className="rounded-lg border border-border">
      <div className="flex items-center gap-3 border-b border-border bg-muted/30 px-4 py-2">
        <span className="grid size-6 place-items-center rounded-full bg-card text-xs font-semibold">
          {sense.senseNumber}
        </span>
        <span className="flex-1 text-sm truncate">{sense.definitionText ?? '(sin definición)'}</span>
        <Button size="sm" variant="ghost" onClick={() => setOpen((v) => !v)}>
          {open ? <X size={14} /> : 'Editar'}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => { if (confirm(`¿Borrar acepción ${sense.senseNumber}?`)) del.mutate(sense.id); }}
          disabled={del.isPending}
        >
          <Trash2 size={14} />
        </Button>
      </div>

      {open && (
        <div className="space-y-3 p-4">
          <div className="grid gap-3 md:grid-cols-4">
            <Field label="Nº">
              <Input type="number" min={1} value={form.senseNumber} onChange={(e) => setForm({ ...form, senseNumber: Number(e.target.value) || 1 })} />
            </Field>
            <Field label="Categoría gramatical">
              <CategorySelect
                value={form.grammaticalCategory}
                onChange={(v) => setForm({ ...form, grammaticalCategory: v })}
              />
            </Field>
            <Field label="Categoría semántica">
              <SemanticCategorySelect
                value={form.semanticCategory}
                onChange={(v) => setForm({ ...form, semanticCategory: v })}
              />
            </Field>
            <Field label="Geográfico">
              <GeographicUsageSelect
                value={form.geographicUsage}
                onChange={(v) => setForm({ ...form, geographicUsage: v })}
              />
            </Field>
          </div>
          <Field label="Definición">
            <Textarea rows={2} value={form.definitionText} onChange={(e) => setForm({ ...form, definitionText: e.target.value })} />
          </Field>
          <Field label="Etimología">
            <Input value={form.etymology} onChange={(e) => setForm({ ...form, etymology: e.target.value })} />
          </Field>
          <div className="flex justify-end">
            <Button onClick={save} disabled={update.isPending}>
              {update.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              Guardar acepción
            </Button>
          </div>

          <CrossReferencesSection entryId={entryId} senseId={sense.id} refs={sense.crossReferences} />
        </div>
      )}
    </div>
  );
}

function CrossReferencesSection({
  entryId, senseId, refs,
}: { entryId: string; senseId: string; refs: SenseDto['crossReferences'] }) {
  const [text, setText] = useState('');
  const create = useCreateCrossReference(entryId);
  const del = useDeleteCrossReference(entryId);

  return (
    <div className="mt-3 rounded-md border border-border bg-muted/20 p-3">
      <h4 className="text-sm font-medium">Referencias cruzadas</h4>
      <ul className="mt-2 flex flex-wrap gap-2">
        {refs.length === 0 && <li className="text-xs text-muted-foreground">Sin referencias.</li>}
        {refs.map((r) => (
          <li key={r.id} className="inline-flex items-center gap-1 rounded-full bg-ref-bg px-2.5 py-1 text-xs font-medium text-ref-fg">
            {r.text}
            <button
              type="button"
              onClick={() => del.mutate(r.id)}
              className="opacity-60 hover:opacity-100"
              title="Borrar referencia"
              disabled={del.isPending}
            >
              <X size={10} />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2">
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="texto de referencia (ej: cachaza)" className="h-8 text-xs" />
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            if (!text.trim()) return;
            create.mutate({ senseId, targetText: text.trim() }, { onSuccess: () => setText('') });
          }}
          disabled={!text.trim() || create.isPending}
        >
          <Plus size={12} />
        </Button>
      </div>
    </div>
  );
}

function NewSenseRow({ entryId, nextNumber }: { entryId: string; nextNumber: number }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<CreateSenseDto>({
    senseNumber: nextNumber,
    grammaticalCategory: '',
    semanticCategory: '',
    geographicUsage: 'Cuba',
    definitionText: '',
    etymology: '',
  });
  const create = useCreateSense(entryId);

  function save() {
    create.mutate(
      {
        senseNumber: form.senseNumber,
        grammaticalCategory: form.grammaticalCategory || undefined,
        semanticCategory: form.semanticCategory || undefined,
        geographicUsage: form.geographicUsage || undefined,
        definitionText: form.definitionText || undefined,
        etymology: form.etymology || undefined,
      },
      { onSuccess: () => { setOpen(false); setForm({ ...form, senseNumber: nextNumber + 1, definitionText: '' }); } },
    );
  }

  if (!open) {
    return (
      <div className="rounded-md border border-dashed border-border bg-muted/20 p-3 text-center">
        <Button variant="outline" onClick={() => setOpen(true)}>
          <Plus size={14} /> Añadir acepción
        </Button>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">Nueva acepción</h4>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}><X size={14} /></Button>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <Field label="Nº"><Input type="number" min={1} value={form.senseNumber} onChange={(e) => setForm({ ...form, senseNumber: Number(e.target.value) || 1 })} /></Field>
        <Field label="Gramatical">
          <CategorySelect
            value={form.grammaticalCategory ?? ''}
            onChange={(v) => setForm({ ...form, grammaticalCategory: v })}
          />
        </Field>
        <Field label="Semántica">
          <SemanticCategorySelect
            value={form.semanticCategory ?? ''}
            onChange={(v) => setForm({ ...form, semanticCategory: v })}
          />
        </Field>
        <Field label="Geográfico">
          <GeographicUsageSelect
            value={form.geographicUsage ?? 'Cuba'}
            onChange={(v) => setForm({ ...form, geographicUsage: v })}
          />
        </Field>
      </div>
      <Field label="Definición"><Textarea rows={2} value={form.definitionText ?? ''} onChange={(e) => setForm({ ...form, definitionText: e.target.value })} /></Field>
      <Field label="Etimología"><Input value={form.etymology ?? ''} onChange={(e) => setForm({ ...form, etymology: e.target.value })} /></Field>
      <div className="flex justify-end">
        <Button onClick={save} disabled={create.isPending}>
          {create.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Crear acepción
        </Button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// Selects para categorías (dropdowns controlados)
// ------------------------------------------------------------
function CategorySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { data: catalogs } = useCatalogs();
  const options = useMemo(() => {
    const base = (catalogs?.grammatical ?? []).map((c) => c.code);
    if (value && !base.includes(value)) base.unshift(value);
    return base.sort((a, b) => a.localeCompare(b, 'es'));
  }, [catalogs, value]);

  return (
    <Select value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— Sin categoría —</option>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </Select>
  );
}

function SemanticCategorySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { data: catalogs } = useCatalogs();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const create = useCreateSemanticCategory();

  const options = useMemo(() => {
    const base = (catalogs?.semantic ?? []).map((c) => c.code);
    if (value && !base.includes(value)) base.unshift(value);
    return base.sort((a, b) => a.localeCompare(b, 'es'));
  }, [catalogs, value]);

  async function handleAdd() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    try {
      await create.mutateAsync(trimmed);
      onChange(trimmed);
      setAdding(false);
      setDraft('');
    } catch { /* toast ya gestionado */ }
  }

  if (adding) {
    return (
      <div className="flex gap-1">
        <Input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="nueva categoría"
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); void handleAdd(); }
            if (e.key === 'Escape') { setAdding(false); setDraft(''); }
          }}
        />
        <Button type="button" size="sm" onClick={handleAdd} disabled={create.isPending || !draft.trim()}>
          {create.isPending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => { setAdding(false); setDraft(''); }}>
          <X size={12} />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-1">
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">— Sin categoría —</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </Select>
      {isAdmin && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setAdding(true)}
          title="Añadir nueva categoría semántica"
        >
          <Plus size={14} />
        </Button>
      )}
    </div>
  );
}

function GeographicUsageSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { data: catalogs } = useCatalogs();
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const create = useCreateGeographicUsage();

  const options = useMemo(() => {
    const all = (catalogs?.geographic ?? []).map((c) => c.code);
    const cuba = 'Cuba';
    const rest = all.filter((o) => o !== cuba).sort((a, b) => a.localeCompare(b, 'es'));
    const ordered = all.includes(cuba) ? [cuba, ...rest] : rest;
    if (value && !ordered.includes(value)) ordered.unshift(value);
    return ordered;
  }, [catalogs, value]);

  async function handleAdd() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    try {
      await create.mutateAsync(trimmed);
      onChange(trimmed);
      setAdding(false);
      setDraft('');
    } catch { /* toast ya gestionado */ }
  }

  if (adding) {
    return (
      <div className="flex gap-1">
        <Input
          autoFocus
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="nueva zona"
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); void handleAdd(); }
            if (e.key === 'Escape') { setAdding(false); setDraft(''); }
          }}
        />
        <Button type="button" size="sm" onClick={handleAdd} disabled={create.isPending || !draft.trim()}>
          {create.isPending ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={() => { setAdding(false); setDraft(''); }}>
          <X size={12} />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-1">
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">— Sin zona —</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </Select>
      {isAdmin && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => setAdding(true)}
          title="Añadir nueva zona geográfica"
        >
          <Plus size={14} />
        </Button>
      )}
    </div>
  );
}

function DangerZone({ entryId, sourceId, isChild }: { entryId: string; sourceId: string; isChild: boolean }) {
  const del = useDeleteEntry(entryId, sourceId);
  return (
    <Card className="border-destructive/30">
      <h2 className="font-serif text-xl font-semibold flex items-center gap-2">
        <AlertTriangle size={18} className="text-destructive" /> Zona peligrosa
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {isChild
          ? 'Borrar esta sub-entrada eliminará también sus acepciones y referencias.'
          : 'Borrar esta entrada eliminará también sus sub-entradas, acepciones y referencias.'}
      </p>
      <div className="mt-4">
        <Button
          variant="danger"
          onClick={() => {
            const msg = isChild
              ? '¿Borrar esta sub-entrada?'
              : '¿Borrar esta entrada y todas sus sub-entradas? Esta acción no se puede deshacer.';
            if (confirm(msg)) del.mutate();
          }}
          disabled={del.isPending}
        >
          {del.isPending && <Loader2 size={14} className="animate-spin" />}
          <Trash2 size={14} /> {isChild ? 'Borrar sub-entrada' : 'Borrar entrada'}
        </Button>
      </div>
    </Card>
  );
}
