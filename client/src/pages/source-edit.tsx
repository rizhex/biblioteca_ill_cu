import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, Loader2 } from 'lucide-react';
import { Button, Card, Field, Input, Select, Textarea } from '@/components/ui/primitives';
import { useSource, useExportSource, useUpdateSource, useVolumes } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';

export function SourceEditPage() {
  const { id } = useParams<{ id: string }>();
  const { data: source, isLoading } = useSource(id);
  const user = useAuthStore((s) => s.user);
  const update = useUpdateSource(id!);
  const exp = useExportSource();
  const { data: volumes = [] } = useVolumes();

  const [form, setForm] = useState({
    title: '',
    fullTitle: '',
    authorName: '',
    publisher: '',
    publishingPlace: '',
    publishingDate: '',
    remarks: '',
    description: '',
    volumeId: '',
  });

  useEffect(() => {
    if (source) {
      setForm({
        title: source.title ?? '',
        fullTitle: source.fullTitle ?? '',
        authorName: source.authorName ?? '',
        publisher: source.publisher ?? '',
        publishingPlace: source.publishingPlace ?? '',
        publishingDate: source.publishingDate ?? '',
        remarks: source.remarks ?? '',
        description: source.description ?? '',
        volumeId: source.volumeId ?? '',
      });
    }
  }, [source]);

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!source) return <p className="text-sm text-destructive">Diccionario no encontrado.</p>;

  const canEdit = user && (user.role === 'admin' || source.assignedEditorId === user.id);
  const isVol1 = source.volumeSlug === 'volumen-1';
  if (!canEdit) {
    return (
      <Card>
        <p className="text-sm text-destructive">No tienes permiso para editar este diccionario.</p>
      </Card>
    );
  }

  function onSave() {
    update.mutate({
      title: form.title || null,
      fullTitle: form.fullTitle || null,
      ...(isVol1 ? { authorName: form.authorName || null } : {}),
      publisher: form.publisher || null,
      publishingPlace: form.publishingPlace || null,
      publishingDate: form.publishingDate || null,
      remarks: form.remarks || null,
      description: form.description || null,
      volumeId: form.volumeId || null,
    });
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link
          to={`/tesoro/sources/${id}`}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Volver al diccionario
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
          Editar metadatos
        </h1>
      </div>

      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Volumen" className="md:col-span-2">
            <Select
              value={form.volumeId}
              onChange={(e) => setForm({ ...form, volumeId: e.target.value })}
            >
              <option value="">— Sin volumen —</option>
              {volumes.map((v) => (
                <option key={v.id} value={v.id}>{v.title} ({v.slug})</option>
              ))}
            </Select>
          </Field>
          <Field label="Título" className="md:col-span-2">
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Título completo" className="md:col-span-2">
            <Textarea
              rows={3}
              value={form.fullTitle}
              onChange={(e) => setForm({ ...form, fullTitle: e.target.value })}
            />
          </Field>
          {isVol1 && (
            <Field label="Autor" className="md:col-span-2">
              <Input
                value={form.authorName}
                onChange={(e) => setForm({ ...form, authorName: e.target.value })}
                placeholder="Nombre del autor o autores"
              />
            </Field>
          )}
          <Field label="Editor / Publisher">
            <Input value={form.publisher} onChange={(e) => setForm({ ...form, publisher: e.target.value })} />
          </Field>
          <Field label="Lugar de publicación">
            <Input
              value={form.publishingPlace}
              onChange={(e) => setForm({ ...form, publishingPlace: e.target.value })}
            />
          </Field>
          <Field label="Fecha de publicación">
            <Input
              value={form.publishingDate}
              onChange={(e) => setForm({ ...form, publishingDate: e.target.value })}
            />
          </Field>
          <Field label="Notas" className="md:col-span-2">
            <Textarea
              rows={3}
              value={form.remarks}
              onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            />
          </Field>
          <Field label="Descripción" className="md:col-span-2">
            <Textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </Field>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outline"
            onClick={() => exp.mutate(id!)}
            disabled={exp.isPending}
          >
            {exp.isPending ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            Exportar XDXF
          </Button>
          <div className="flex gap-2">
            <Link to={`/tesoro/sources/${id}`}>
              <Button variant="ghost">Cancelar</Button>
            </Link>
            <Button onClick={onSave} disabled={update.isPending}>
              {update.isPending && <Loader2 size={16} className="animate-spin" />}
              Guardar cambios
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
