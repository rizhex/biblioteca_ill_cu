import { useState } from 'react';
import { Loader2, Plus, Save, Trash2, X } from 'lucide-react';
import { Button, Card, Field, Input, Textarea } from '@/components/ui/primitives';
import {
  useVolumes, useCreateVolume, useUpdateVolume, useDeleteVolume,
} from '@/features/lexicon/hooks';
import type { VolumeListItem } from '@/features/lexicon/types';

export function VolumesTab() {
  const { data: volumes = [], isLoading } = useVolumes();
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold">Volúmenes del Tesoro</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Agrupa los diccionarios por volumen y documenta su metodología.
            </p>
          </div>
          <Button onClick={() => setCreating((v) => !v)} disabled={creating}>
            <Plus size={14} /> Nuevo volumen
          </Button>
        </div>
      </Card>

      {creating && <NewVolumeCard onClose={() => setCreating(false)} />}

      {isLoading && <p className="text-sm text-muted-foreground">Cargando…</p>}

      <div className="space-y-4">
        {volumes.map((v) => (
          <VolumeRow key={v.id} volume={v} />
        ))}
      </div>
    </div>
  );
}

function VolumeRow({ volume }: { volume: VolumeListItem }) {
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const del = useDeleteVolume();

  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {volume.slug}
          </div>
          <h3 className="mt-1 font-serif text-xl font-semibold">{volume.title}</h3>
          <div className="mt-1 text-xs text-muted-foreground">
            {volume.sourceCount} diccionarios · {volume.entryCount} entradas · {volume.senseCount} acepciones
          </div>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing((v) => !v)}>
            {editing ? <X size={14} /> : 'Editar'}
          </Button>
          {confirmDel ? (
            <>
              <Button size="sm" variant="danger" onClick={() => del.mutate(volume.id)} disabled={del.isPending}>
                {del.isPending && <Loader2 size={14} className="animate-spin" />}
                Confirmar
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmDel(false)}>Cancelar</Button>
            </>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setConfirmDel(true)} title="Eliminar">
              <Trash2 size={14} />
            </Button>
          )}
        </div>
      </div>

      {editing && <VolumeEditor volume={volume} onClose={() => setEditing(false)} />}
    </Card>
  );
}

function VolumeEditor({ volume, onClose }: { volume: VolumeListItem; onClose: () => void }) {
  const update = useUpdateVolume();
  const [form, setForm] = useState({
    title: volume.title,
    description: volume.description ?? '',
    methodology: volume.methodology ?? '',
    sortOrder: volume.sortOrder,
  });

  function save() {
    update.mutate({
      id: volume.id,
      dto: {
        title: form.title.trim(),
        description: form.description || null,
        methodology: form.methodology || null,
        sortOrder: Number(form.sortOrder),
      },
    }, { onSuccess: () => onClose() });
  }

  return (
    <div className="mt-4 space-y-3 border-t border-border pt-4">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Título">
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="Orden">
          <Input
            type="number"
            value={form.sortOrder}
            onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
          />
        </Field>
        <Field label="Descripción" className="md:col-span-2">
          <Textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        <Field label="Metodología" className="md:col-span-2">
          <Textarea
            rows={4}
            value={form.methodology}
            onChange={(e) => setForm({ ...form, methodology: e.target.value })}
          />
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={save} disabled={update.isPending}>
          {update.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Guardar
        </Button>
      </div>
    </div>
  );
}

function NewVolumeCard({ onClose }: { onClose: () => void }) {
  const create = useCreateVolume();
  const [form, setForm] = useState({
    title: '',
    slug: '',
    description: '',
    methodology: '',
    sortOrder: 0,
  });

  function save() {
    if (!form.title.trim() || !form.slug.trim()) return;
    create.mutate({
      title: form.title.trim(),
      slug: form.slug.trim(),
      description: form.description || null,
      methodology: form.methodology || null,
      sortOrder: Number(form.sortOrder) || 0,
    }, { onSuccess: () => onClose() });
  }

  return (
    <Card className="border-primary/40 bg-primary/5">
      <div className="flex items-center justify-between">
        <h3 className="font-serif text-lg font-semibold">Nuevo volumen</h3>
        <Button size="sm" variant="ghost" onClick={onClose}><X size={14} /></Button>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <Field label="Título">
          <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <Field label="Slug (URL)">
          <Input
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            placeholder="volumen-3"
          />
        </Field>
        <Field label="Orden">
          <Input
            type="number"
            value={form.sortOrder}
            onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
          />
        </Field>
        <Field label="Descripción" className="md:col-span-2">
          <Textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>
        <Field label="Metodología" className="md:col-span-2">
          <Textarea
            rows={3}
            value={form.methodology}
            onChange={(e) => setForm({ ...form, methodology: e.target.value })}
          />
        </Field>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button
          onClick={save}
          disabled={create.isPending || !form.title.trim() || !form.slug.trim()}
        >
          {create.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Crear
        </Button>
      </div>
    </Card>
  );
}
