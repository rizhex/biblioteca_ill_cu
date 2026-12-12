import { useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CornerDownRight, Loader2 } from 'lucide-react';
import { Button, Card, Field, Input, Textarea } from '@/components/ui/primitives';
import { useCreateEntry, useEntry, useSource } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';

export function NewEntryPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const parentId = searchParams.get('parentId');

  const { data: source } = useSource(id);
  const { data: parentEntry } = useEntry(parentId ?? undefined);
  const user = useAuthStore((s) => s.user);
  const create = useCreateEntry(id!);

  const [form, setForm] = useState({ headword: '', regForm: '', infoText: '' });

  const canEdit = user && source && (user.role === 'admin' || source.assignedEditorId === user.id);
  if (!canEdit) {
    return <Card><p className="text-sm text-destructive">Sin permiso para este diccionario.</p></Card>;
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.headword.trim()) return;
    create.mutate({
      headword: form.headword.trim(),
      regForm: form.regForm.trim() || undefined,
      infoText: form.infoText.trim() || undefined,
      parentId: parentId || undefined,
    });
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <Link
          to={parentId ? `/tesoro/entries/${parentId}` : `/tesoro/sources/${id}`}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← Volver
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
          {parentId ? 'Nueva sub-entrada' : 'Nueva entrada'}
        </h1>
        {source && (
          <p className="text-sm text-muted-foreground mt-1">
            en {source.title ?? source.fileName}
          </p>
        )}
      </div>

      {parentEntry && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm flex items-center gap-2">
          <CornerDownRight size={14} className="text-primary" />
          <span className="text-muted-foreground">Sub-entrada de:</span>
          <strong className="font-serif">
            {parentEntry.headwords.map((h) => h.displayForm).join(', ')}
          </strong>
          <Link
            to={`/tesoro/entries/${parentEntry.id}`}
            className="ml-auto text-xs text-primary hover:underline"
          >
            Ver padre
          </Link>
        </div>
      )}

      <Card>
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Lema principal *">
            <Input
              autoFocus
              required
              value={form.headword}
              onChange={(e) => setForm({ ...form, headword: e.target.value })}
              placeholder={parentId ? 'ej: partir chinas' : 'ej: guarapo'}
            />
          </Field>
          <Field label="Forma reglada (opcional)">
            <Input
              value={form.regForm}
              onChange={(e) => setForm({ ...form, regForm: e.target.value })}
            />
          </Field>
          <Field label="Info / notas (opcional)">
            <Textarea
              rows={2}
              value={form.infoText}
              onChange={(e) => setForm({ ...form, infoText: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Link to={parentId ? `/tesoro/entries/${parentId}` : `/tesoro/sources/${id}`}>
              <Button type="button" variant="ghost">Cancelar</Button>
            </Link>
            <Button type="submit" disabled={!form.headword.trim() || create.isPending}>
              {create.isPending && <Loader2 size={14} className="animate-spin" />}
              {parentId ? 'Crear sub-entrada' : 'Crear y editar'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
