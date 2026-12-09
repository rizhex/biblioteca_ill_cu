#!/usr/bin/env bash
set -euo pipefail

if [ ! -f package.json ] || ! grep -q '"name": "client"' package.json; then
  echo "⚠️  Ejecuta desde la carpeta 'client/' del frontend."
  exit 1
fi

echo "================================================================"
echo "  Frontend F2 — admin panel + editores"
echo "================================================================"

# ================================================================
echo "[1/10] Primitives UI"
mkdir -p src/components/ui
cat > src/components/ui/primitives.tsx <<'EOF'
import type {
  ButtonHTMLAttributes, InputHTMLAttributes, ReactNode,
  SelectHTMLAttributes, TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/lib/utils';

export function Label({ children, htmlFor }: { children: ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium">
      {children}
    </label>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none transition',
        'focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:opacity-50',
        className,
      )}
      {...rest}
    />
  );
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none transition',
        'focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:opacity-50',
        className,
      )}
      {...rest}
    />
  );
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none transition',
        'focus:border-ring focus:ring-2 focus:ring-ring/20 disabled:opacity-50',
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

const buttonStyles: Record<Variant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
  outline: 'border border-border bg-card hover:bg-muted',
  ghost: 'hover:bg-muted',
  danger: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
};

export function Button({
  variant = 'primary',
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed',
        buttonStyles[variant],
        className,
      )}
      {...rest}
    />
  );
}

export function Field({
  label,
  htmlFor,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-xl border border-border bg-card p-6', className)}>{children}</div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={cn('animate-spin', className)}
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
EOF

# ================================================================
echo "[2/10] API client: apiBlob + download helper"
cat >> src/lib/api.ts <<'EOF'

export async function apiBlob(path: string): Promise<{ blob: Blob; filename?: string }> {
  const token = useAuthStore.getState().token;
  const res = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    let body: unknown = null;
    try { body = await res.json(); } catch { /* ignore */ }
    const message =
      (body as { message?: string | string[] })?.message;
    const flat = Array.isArray(message) ? message.join(', ') : message;
    if (res.status === 401) useAuthStore.getState().clearAuth();
    throw new ApiError(res.status, body, flat ?? `HTTP ${res.status}`);
  }
  const blob = await res.blob();
  const cd = res.headers.get('content-disposition') ?? '';
  const match = cd.match(/filename="?([^";]+)"?/);
  return { blob, filename: match?.[1] };
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
EOF

# ================================================================
echo "[3/10] Lexicon API: mutations endpoints"
cat >> src/features/lexicon/api.ts <<'EOF'

import { apiBlob, triggerDownload } from '@/lib/api';

// ---- tipos adicionales ----
export interface ImportResult {
  sourceId: string;
  entriesCreated: number;
  entriesUpdated: number;
  entriesSkipped: number;
  headwords: number;
  senses: number;
  crossReferences: number;
  crossReferencesResolved: number;
  durationMs: number;
}

export interface CreateEntryDto {
  headword: string;
  regForm?: string;
  infoText?: string;
  parentId?: string;
}

export interface UpdateEntryDto {
  infoText?: string | null;
}

export interface CreateHeadwordDto {
  displayForm: string;
  regForm?: string;
  position?: number;
}

export interface UpdateHeadwordDto {
  displayForm?: string;
  regForm?: string | null;
  position?: number;
}

export interface CreateSenseDto {
  senseNumber: number;
  grammaticalCategory?: string;
  semanticCategory?: string;
  geographicUsage?: string;
  definitionText?: string;
  etymology?: string;
  crossReferences?: string[];
}

export interface UpdateSenseDto {
  senseNumber?: number;
  grammaticalCategory?: string | null;
  semanticCategory?: string | null;
  geographicUsage?: string | null;
  definitionText?: string | null;
  etymology?: string | null;
}

export interface UpdateSourceDto {
  title?: string | null;
  fullTitle?: string | null;
  publisher?: string | null;
  publishingPlace?: string | null;
  publishingDate?: string | null;
  remarks?: string | null;
  description?: string | null;
}

// ---- endpoints ----
export const lexiconMutations = {
  importXml: (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api<ImportResult>('/lexicon/import', { method: 'POST', body: fd });
  },

  updateSource: (id: string, dto: UpdateSourceDto) =>
    api(`/lexicon/sources/${id}`, { method: 'PATCH', body: JSON.stringify(dto) }),

  deleteSource: (id: string) =>
    api(`/lexicon/sources/${id}`, { method: 'DELETE' }),

  assignEditor: (sourceId: string, userId: string) =>
    api(`/lexicon/sources/${sourceId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    }),

  unassignEditor: (sourceId: string) =>
    api(`/lexicon/sources/${sourceId}/assign`, { method: 'DELETE' }),

  async exportSource(sourceId: string): Promise<void> {
    const { blob, filename } = await apiBlob(`/lexicon/sources/${sourceId}/export`);
    triggerDownload(blob, filename ?? `export-${sourceId}.xml`);
  },

  createEntry: (sourceId: string, dto: CreateEntryDto) =>
    api<{ id: string }>(`/lexicon/sources/${sourceId}/entries`, {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  updateEntry: (entryId: string, dto: UpdateEntryDto) =>
    api(`/lexicon/entries/${entryId}`, { method: 'PATCH', body: JSON.stringify(dto) }),

  deleteEntry: (entryId: string) =>
    api(`/lexicon/entries/${entryId}`, { method: 'DELETE' }),

  createHeadword: (entryId: string, dto: CreateHeadwordDto) =>
    api(`/lexicon/entries/${entryId}/headwords`, {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  updateHeadword: (headwordId: string, dto: UpdateHeadwordDto) =>
    api(`/lexicon/headwords/${headwordId}`, {
      method: 'PATCH',
      body: JSON.stringify(dto),
    }),

  deleteHeadword: (headwordId: string) =>
    api(`/lexicon/headwords/${headwordId}`, { method: 'DELETE' }),

  createSense: (entryId: string, dto: CreateSenseDto) =>
    api(`/lexicon/entries/${entryId}/senses`, {
      method: 'POST',
      body: JSON.stringify(dto),
    }),

  updateSense: (senseId: string, dto: UpdateSenseDto) =>
    api(`/lexicon/senses/${senseId}`, { method: 'PATCH', body: JSON.stringify(dto) }),

  deleteSense: (senseId: string) =>
    api(`/lexicon/senses/${senseId}`, { method: 'DELETE' }),

  createCrossReference: (senseId: string, targetText: string) =>
    api(`/lexicon/senses/${senseId}/cross-references`, {
      method: 'POST',
      body: JSON.stringify({ targetText }),
    }),

  deleteCrossReference: (refId: string) =>
    api(`/lexicon/cross-references/${refId}`, { method: 'DELETE' }),
};
EOF

# ================================================================
echo "[4/10] Lexicon mutations hooks"
cat >> src/features/lexicon/hooks.ts <<'EOF'

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { lexiconMutations } from './api';

function errMsg(err: unknown, fallback: string): string {
  const m = (err as { message?: string })?.message;
  return m ?? fallback;
}

export function useImportXml() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: lexiconMutations.importXml,
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      toast.success(
        `Importado: ${r.entriesCreated} nuevas, ${r.entriesUpdated} actualizadas, ${r.entriesSkipped} respetadas`,
      );
    },
    onError: (e) => toast.error(errMsg(e, 'Error al importar XML')),
  });
}

export function useUpdateSource(sourceId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof lexiconMutations.updateSource>[1]) =>
      lexiconMutations.updateSource(sourceId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'source', sourceId] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      toast.success('Diccionario actualizado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al actualizar')),
  });
}

export function useDeleteSource() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: lexiconMutations.deleteSource,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      toast.success('Diccionario eliminado');
      navigate('/sources');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al eliminar')),
  });
}

export function useAssignEditor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sourceId, userId }: { sourceId: string; userId: string }) =>
      lexiconMutations.assignEditor(sourceId, userId),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'source', vars.sourceId] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      toast.success('Editor asignado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al asignar')),
  });
}

export function useUnassignEditor() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sourceId: string) => lexiconMutations.unassignEditor(sourceId),
    onSuccess: (_, sourceId) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'source', sourceId] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'sources'] });
      toast.success('Editor desasignado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al desasignar')),
  });
}

export function useExportSource() {
  return useMutation({
    mutationFn: (sourceId: string) => lexiconMutations.exportSource(sourceId),
    onSuccess: () => toast.success('Exportación lista'),
    onError: (e) => toast.error(errMsg(e, 'Error al exportar')),
  });
}

export function useCreateEntry(sourceId: string) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: (dto: Parameters<typeof lexiconMutations.createEntry>[1]) =>
      lexiconMutations.createEntry(sourceId, dto),
    onSuccess: (entry) => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entries', sourceId] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'source', sourceId] });
      toast.success('Entrada creada');
      navigate(`/entries/${entry.id}/edit`);
    },
    onError: (e) => toast.error(errMsg(e, 'Error al crear entrada')),
  });
}

export function useUpdateEntry(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof lexiconMutations.updateEntry>[1]) =>
      lexiconMutations.updateEntry(entryId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Entrada actualizada');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al actualizar')),
  });
}

export function useDeleteEntry(entryId: string, sourceId: string) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: () => lexiconMutations.deleteEntry(entryId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entries', sourceId] });
      qc.invalidateQueries({ queryKey: ['lexicon', 'source', sourceId] });
      toast.success('Entrada eliminada');
      navigate(`/sources/${sourceId}`);
    },
    onError: (e) => toast.error(errMsg(e, 'Error al eliminar')),
  });
}

export function useCreateHeadword(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof lexiconMutations.createHeadword>[1]) =>
      lexiconMutations.createHeadword(entryId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Lema añadido');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al añadir lema')),
  });
}

export function useUpdateHeadword(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Parameters<typeof lexiconMutations.updateHeadword>[1] }) =>
      lexiconMutations.updateHeadword(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Lema actualizado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al actualizar lema')),
  });
}

export function useDeleteHeadword(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (headwordId: string) => lexiconMutations.deleteHeadword(headwordId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Lema eliminado');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al eliminar lema')),
  });
}

export function useCreateSense(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: Parameters<typeof lexiconMutations.createSense>[1]) =>
      lexiconMutations.createSense(entryId, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Acepción añadida');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al añadir acepción')),
  });
}

export function useUpdateSense(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: Parameters<typeof lexiconMutations.updateSense>[1] }) =>
      lexiconMutations.updateSense(id, dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Acepción actualizada');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al actualizar acepción')),
  });
}

export function useDeleteSense(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (senseId: string) => lexiconMutations.deleteSense(senseId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Acepción eliminada');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al eliminar acepción')),
  });
}

export function useCreateCrossReference(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ senseId, targetText }: { senseId: string; targetText: string }) =>
      lexiconMutations.createCrossReference(senseId, targetText),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Referencia añadida');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al añadir referencia')),
  });
}

export function useDeleteCrossReference(entryId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (refId: string) => lexiconMutations.deleteCrossReference(refId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lexicon', 'entry', entryId] });
      toast.success('Referencia eliminada');
    },
    onError: (e) => toast.error(errMsg(e, 'Error al eliminar referencia')),
  });
}
EOF

# ================================================================
echo "[5/10] Users API + hooks"
cat >> src/features/auth/api.ts <<'EOF'

export interface UserListItem {
  id: string;
  email: string;
  role: 'admin' | 'editor';
  isActive: boolean;
}

export const usersApi = {
  list: () => api<UserListItem[]>('/auth/users'),
  create: (dto: { email: string; password: string; role: 'admin' | 'editor' }) =>
    api<UserListItem>('/auth/users', { method: 'POST', body: JSON.stringify(dto) }),
  toggleActive: (id: string) =>
    api<UserListItem>(`/auth/users/${id}/toggle-active`, { method: 'PATCH' }),
};
EOF

cat >> src/features/auth/hooks.ts <<'EOF'

import { usersApi, type UserListItem } from './api';

export function useUsers() {
  return useQuery({
    queryKey: ['auth', 'users'],
    queryFn: usersApi.list,
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['auth', 'users'] });
      toast.success('Usuario creado');
    },
    onError: (e) => toast.error((e as { message?: string }).message ?? 'Error al crear'),
  });
}

export function useToggleUserActive() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: usersApi.toggleActive,
    onSuccess: (u: UserListItem) => {
      qc.invalidateQueries({ queryKey: ['auth', 'users'] });
      toast.success(u.isActive ? 'Usuario activado' : 'Usuario desactivado');
    },
    onError: (e) => toast.error((e as { message?: string }).message ?? 'Error'),
  });
}
EOF

# ================================================================
echo "[6/10] Página /admin (tabs)"
mkdir -p src/pages/admin

cat > src/pages/admin/index.tsx <<'EOF'
import { useState } from 'react';
import { FileUp, Users, LibraryBig } from 'lucide-react';
import { ImportTab } from './import-tab';
import { UsersTab } from './users-tab';
import { SourcesTab } from './sources-tab';
import { cn } from '@/lib/utils';

type Tab = 'import' | 'users' | 'sources';

const tabs: Array<{ id: Tab; label: string; icon: typeof FileUp }> = [
  { id: 'import', label: 'Importar XML', icon: FileUp },
  { id: 'users', label: 'Usuarios', icon: Users },
  { id: 'sources', label: 'Diccionarios', icon: LibraryBig },
];

export function AdminPage() {
  const [tab, setTab] = useState<Tab>('import');

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Administración</h1>
        <p className="mt-1 text-muted-foreground">
          Importar diccionarios, gestionar usuarios y asignar editores.
        </p>
      </div>

      <div className="border-b border-border">
        <nav className="-mb-px flex gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-medium transition',
                tab === t.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              <t.icon size={15} />
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      <div>
        {tab === 'import' && <ImportTab />}
        {tab === 'users' && <UsersTab />}
        {tab === 'sources' && <SourcesTab />}
      </div>
    </div>
  );
}
EOF

cat > src/pages/admin/import-tab.tsx <<'EOF'
import { useState, type ChangeEvent, type DragEvent } from 'react';
import { FileUp, Loader2, UploadCloud } from 'lucide-react';
import { Card, Button } from '@/components/ui/primitives';
import { useImportXml } from '@/features/lexicon/hooks';
import { cn } from '@/lib/utils';

export function ImportTab() {
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const importMut = useImportXml();

  function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const f = files[0];
    if (!/\.xml$/i.test(f.name)) return;
    setFile(f);
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  }

  function onPick(e: ChangeEvent<HTMLInputElement>) {
    handleFiles(e.target.files);
  }

  async function doImport() {
    if (!file) return;
    await importMut.mutateAsync(file);
    setFile(null);
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="font-serif text-xl font-semibold">Importar diccionario XDXF</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Si el archivo ya existe (mismo nombre), las entradas no editadas se
          actualizan y las editadas se respetan. Las nuevas se añaden.
        </p>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'mt-6 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-12 transition',
            dragging ? 'border-primary bg-primary/5' : 'border-border bg-muted/30',
          )}
        >
          <UploadCloud size={32} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Arrastra un archivo <code className="rounded bg-card px-1">.xml</code> aquí
          </p>
          <label className="cursor-pointer text-sm font-medium text-primary hover:underline">
            o selecciona un archivo
            <input type="file" accept=".xml" className="hidden" onChange={onPick} />
          </label>
          {file && (
            <div className="mt-3 flex items-center gap-2 rounded-md bg-card px-3 py-1.5 text-sm">
              <FileUp size={14} />
              <span>{file.name}</span>
              <span className="text-xs text-muted-foreground">
                ({(file.size / 1024).toFixed(1)} KB)
              </span>
            </div>
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <Button onClick={doImport} disabled={!file || importMut.isPending}>
            {importMut.isPending && <Loader2 size={16} className="animate-spin" />}
            {importMut.isPending ? 'Importando…' : 'Importar'}
          </Button>
        </div>
      </Card>

      {importMut.data && (
        <Card>
          <h3 className="font-semibold">Resultado</h3>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">Creadas</dt>
              <dd className="font-serif text-2xl font-semibold">{importMut.data.entriesCreated}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Actualizadas</dt>
              <dd className="font-serif text-2xl font-semibold">{importMut.data.entriesUpdated}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Respetadas</dt>
              <dd className="font-serif text-2xl font-semibold">{importMut.data.entriesSkipped}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Duración</dt>
              <dd className="font-serif text-2xl font-semibold">{importMut.data.durationMs}ms</dd>
            </div>
          </dl>
        </Card>
      )}
    </div>
  );
}
EOF

cat > src/pages/admin/users-tab.tsx <<'EOF'
import { useState, type FormEvent } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import { Button, Card, Field, Input, Select } from '@/components/ui/primitives';
import { useCreateUser, useToggleUserActive, useUsers } from '@/features/auth/hooks';
import { useAuthStore } from '@/stores/auth.store';

export function UsersTab() {
  const { data: users = [], isLoading } = useUsers();
  const create = useCreateUser();
  const toggle = useToggleUserActive();
  const me = useAuthStore((s) => s.user);

  const [form, setForm] = useState({ email: '', password: '', role: 'editor' as 'admin' | 'editor' });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    create.mutate(form, {
      onSuccess: () => setForm({ email: '', password: '', role: 'editor' }),
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="font-serif text-xl font-semibold flex items-center gap-2">
          <UserPlus size={18} /> Nuevo usuario
        </h2>
        <form onSubmit={onSubmit} className="mt-4 grid gap-3 md:grid-cols-4">
          <Field label="Email" className="md:col-span-2">
            <Input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="editor@ill.cu"
            />
          </Field>
          <Field label="Contraseña">
            <Input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </Field>
          <Field label="Rol">
            <Select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as 'admin' | 'editor' })}
            >
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </Select>
          </Field>
          <div className="md:col-span-4 flex justify-end">
            <Button type="submit" disabled={create.isPending}>
              {create.isPending && <Loader2 size={16} className="animate-spin" />}
              Crear usuario
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <h2 className="font-serif text-xl font-semibold">Usuarios existentes</h2>
        {isLoading ? (
          <p className="mt-3 text-sm text-muted-foreground">Cargando…</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {users.map((u) => (
              <li key={u.id} className="flex items-center gap-3 py-3">
                <div className="flex-1">
                  <div className="font-medium">{u.email}</div>
                  <div className="text-xs text-muted-foreground">
                    <span className="rounded-full bg-primary/10 px-2 py-0.5 font-semibold uppercase tracking-wider text-primary">
                      {u.role}
                    </span>
                    {!u.isActive && (
                      <span className="ml-2 rounded-full bg-destructive/10 px-2 py-0.5 font-semibold uppercase tracking-wider text-destructive">
                        inactivo
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={u.isActive ? 'outline' : 'primary'}
                  onClick={() => toggle.mutate(u.id)}
                  disabled={toggle.isPending || u.id === me?.id}
                  title={u.id === me?.id ? 'No puedes desactivar tu propia cuenta' : undefined}
                >
                  {u.isActive ? 'Desactivar' : 'Activar'}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
EOF

cat > src/pages/admin/sources-tab.tsx <<'EOF'
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Loader2, Trash2 } from 'lucide-react';
import { Button, Card, Select } from '@/components/ui/primitives';
import {
  useAssignEditor, useDeleteSource, useSources, useUnassignEditor,
} from '@/features/lexicon/hooks';
import { useUsers } from '@/features/auth/hooks';

export function SourcesTab() {
  const { data: sources = [], isLoading } = useSources();
  const { data: users = [] } = useUsers();
  const editors = users.filter((u) => u.role === 'editor' && u.isActive);

  const assign = useAssignEditor();
  const unassign = useUnassignEditor();
  const del = useDeleteSource();

  const [confirmId, setConfirmId] = useState<string | null>(null);

  return (
    <Card>
      <h2 className="font-serif text-xl font-semibold">Diccionarios y editores</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Cada diccionario puede tener un editor asignado exclusivo.
      </p>

      {isLoading ? (
        <p className="mt-3 text-sm text-muted-foreground">Cargando…</p>
      ) : sources.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Aún no hay diccionarios.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {sources.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 py-4">
              <div className="min-w-0 flex-1">
                <Link
                  to={`/sources/${s.id}`}
                  className="inline-flex items-center gap-1 font-medium hover:text-primary"
                >
                  {s.title ?? s.fileName ?? 'Diccionario'}
                  <ExternalLink size={12} />
                </Link>
                <div className="text-xs text-muted-foreground">
                  {s.entryCount} entradas · {s.senseCount} acepciones
                </div>
              </div>

              <div className="w-64">
                <Select
                  value={s.assignedEditorId ?? ''}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (!v) unassign.mutate(s.id);
                    else assign.mutate({ sourceId: s.id, userId: v });
                  }}
                  disabled={assign.isPending || unassign.isPending}
                >
                  <option value="">— Sin editor —</option>
                  {editors.map((ed) => (
                    <option key={ed.id} value={ed.id}>
                      {ed.email}
                    </option>
                  ))}
                </Select>
              </div>

              {confirmId === s.id ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="danger" onClick={() => del.mutate(s.id)} disabled={del.isPending}>
                    {del.isPending && <Loader2 size={14} className="animate-spin" />}
                    Confirmar
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmId(null)}>
                    Cancelar
                  </Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setConfirmId(s.id)} title="Borrar diccionario">
                  <Trash2 size={14} />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
EOF

# ================================================================
echo "[7/10] Página /sources/:id/edit"
cat > src/pages/source-edit.tsx <<'EOF'
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download, Loader2 } from 'lucide-react';
import { Button, Card, Field, Input, Textarea } from '@/components/ui/primitives';
import { useSource, useExportSource, useUpdateSource } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';

export function SourceEditPage() {
  const { id } = useParams<{ id: string }>();
  const { data: source, isLoading } = useSource(id);
  const user = useAuthStore((s) => s.user);
  const update = useUpdateSource(id!);
  const exp = useExportSource();

  const [form, setForm] = useState({
    title: '',
    fullTitle: '',
    publisher: '',
    publishingPlace: '',
    publishingDate: '',
    remarks: '',
    description: '',
  });

  useEffect(() => {
    if (source) {
      setForm({
        title: source.title ?? '',
        fullTitle: source.fullTitle ?? '',
        publisher: source.publisher ?? '',
        publishingPlace: source.publishingPlace ?? '',
        publishingDate: source.publishingDate ?? '',
        remarks: source.remarks ?? '',
        description: source.description ?? '',
      });
    }
  }, [source]);

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!source) return <p className="text-sm text-destructive">Diccionario no encontrado.</p>;

  const canEdit = user && (user.role === 'admin' || source.assignedEditorId === user.id);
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
      publisher: form.publisher || null,
      publishingPlace: form.publishingPlace || null,
      publishingDate: form.publishingDate || null,
      remarks: form.remarks || null,
      description: form.description || null,
    });
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link
          to={`/sources/${id}`}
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
            <Link to={`/sources/${id}`}>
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
EOF

# ================================================================
echo "[8/10] Página /entries/:id/edit (el grande)"
cat > src/pages/entry-edit.tsx <<'EOF'
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle, Loader2, Plus, Save, Trash2, X,
} from 'lucide-react';
import { Button, Card, Field, Input, Select, Textarea } from '@/components/ui/primitives';
import {
  useCreateCrossReference, useCreateHeadword, useCreateSense,
  useDeleteCrossReference, useDeleteEntry, useDeleteHeadword, useDeleteSense,
  useEntry, useSource, useUpdateEntry, useUpdateHeadword, useUpdateSense,
} from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';
import type {
  CreateSenseDto, HeadwordDto, SenseDto,
} from '@/features/lexicon/types';

// ============================================================
// Página principal
// ============================================================
export function EntryEditPage() {
  const { id } = useParams<{ id: string }>();
  const { data: entry, isLoading } = useEntry(id);
  const { data: source } = useSource(entry?.sourceId);
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!entry) return <p className="text-sm text-destructive">Entrada no encontrada.</p>;

  const canEdit = user && source && (user.role === 'admin' || source.assignedEditorId === user.id);
  if (!canEdit) {
    return (
      <Card>
        <p className="text-sm text-destructive">No tienes permiso para editar esta entrada.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to={`/entries/${entry.id}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Volver a la entrada
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">
          Editar: {entry.headwords.map((h) => h.displayForm).join(', ') || '—'}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Diccionario: <Link to={`/sources/${entry.sourceId}`} className="hover:underline">{source?.title ?? source?.fileName}</Link>
        </p>
      </div>

      <EntryInfoSection entryId={entry.id} infoText={entry.infoText} />
      <HeadwordsSection entryId={entry.id} headwords={entry.headwords} />
      <SensesSection entryId={entry.id} senses={entry.senses} />

      <DangerZone entryId={entry.id} sourceId={entry.sourceId} />
    </div>
  );
}

// ============================================================
// Sección: info general
// ============================================================
function EntryInfoSection({ entryId, infoText }: { entryId: string; infoText: string | null }) {
  const [value, setValue] = useState(infoText ?? '');
  const update = useUpdateEntry(entryId);

  return (
    <Card>
      <h2 className="font-serif text-xl font-semibold">Información general</h2>
      <div className="mt-3 space-y-3">
        <Field label="Info / notas de la entrada">
          <Textarea
            rows={2}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder='Ej: "agrioso, sa"'
          />
        </Field>
        <div className="flex justify-end">
          <Button
            onClick={() => update.mutate({ infoText: value || null })}
            disabled={update.isPending}
          >
            {update.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Guardar
          </Button>
        </div>
      </div>
    </Card>
  );
}

// ============================================================
// Sección: headwords
// ============================================================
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
      <Input
        value={display}
        onChange={(e) => setDisplay(e.target.value)}
        className="flex-1 min-w-[150px]"
        placeholder="Lema"
      />
      <Input
        value={reg}
        onChange={(e) => setReg(e.target.value)}
        className="w-40"
        placeholder="reg (opcional)"
      />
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
        onClick={() => {
          if (confirm(`¿Borrar el lema "${headword.displayForm}"?`)) del.mutate(headword.id);
        }}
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
      <Input
        value={display}
        onChange={(e) => setDisplay(e.target.value)}
        className="flex-1 min-w-[150px]"
        placeholder="Nuevo lema…"
      />
      <Input
        value={reg}
        onChange={(e) => setReg(e.target.value)}
        className="w-40"
        placeholder="reg (opcional)"
      />
      <Button size="sm" onClick={add} disabled={!display.trim() || create.isPending}>
        {create.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
        Añadir
      </Button>
    </div>
  );
}

// ============================================================
// Sección: senses
// ============================================================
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
              <Input
                type="number"
                min={1}
                value={form.senseNumber}
                onChange={(e) => setForm({ ...form, senseNumber: Number(e.target.value) || 1 })}
              />
            </Field>
            <Field label="Categoría gramatical">
              <Input
                value={form.grammaticalCategory}
                onChange={(e) => setForm({ ...form, grammaticalCategory: e.target.value })}
                placeholder="verbo, sustantivo…"
              />
            </Field>
            <Field label="Categoría semántica">
              <Input
                value={form.semanticCategory}
                onChange={(e) => setForm({ ...form, semanticCategory: e.target.value })}
                placeholder="temperatura, animales…"
              />
            </Field>
            <Field label="Geográfico">
              <Input
                value={form.geographicUsage}
                onChange={(e) => setForm({ ...form, geographicUsage: e.target.value })}
                placeholder="Cuba…"
              />
            </Field>
          </div>
          <Field label="Definición">
            <Textarea
              rows={2}
              value={form.definitionText}
              onChange={(e) => setForm({ ...form, definitionText: e.target.value })}
            />
          </Field>
          <Field label="Etimología">
            <Input
              value={form.etymology}
              onChange={(e) => setForm({ ...form, etymology: e.target.value })}
            />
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
        {refs.map((r, i) => (
          <li
            key={`${r.text}-${i}`}
            className="inline-flex items-center gap-1 rounded-full bg-ref-bg px-2.5 py-1 text-xs font-medium text-ref-fg"
          >
            {r.text}
            <button
              type="button"
              onClick={() => del.mutate(r.targetHeadwordId ?? '')}
              className="opacity-60 hover:opacity-100"
              title="Borrar referencia"
              // Nota: el backend necesita el id de la referencia, no el headwordId.
              // El DTO actual no expone ese id, así que deshabilitamos el borrado
              // por ahora — se resuelve en un endpoint de listado de refs con id.
              disabled
            >
              <X size={10} />
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="texto de referencia (ej: cachaza)"
          className="h-8 text-xs"
        />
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
    geographicUsage: '',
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
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          <X size={14} />
        </Button>
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        <Field label="Nº">
          <Input
            type="number"
            min={1}
            value={form.senseNumber}
            onChange={(e) => setForm({ ...form, senseNumber: Number(e.target.value) || 1 })}
          />
        </Field>
        <Field label="Categoría gramatical">
          <Input
            value={form.grammaticalCategory ?? ''}
            onChange={(e) => setForm({ ...form, grammaticalCategory: e.target.value })}
            placeholder="verbo…"
          />
        </Field>
        <Field label="Categoría semántica">
          <Input
            value={form.semanticCategory ?? ''}
            onChange={(e) => setForm({ ...form, semanticCategory: e.target.value })}
            placeholder="temperatura…"
          />
        </Field>
        <Field label="Geográfico">
          <Input
            value={form.geographicUsage ?? ''}
            onChange={(e) => setForm({ ...form, geographicUsage: e.target.value })}
            placeholder="Cuba…"
          />
        </Field>
      </div>
      <Field label="Definición">
        <Textarea
          rows={2}
          value={form.definitionText ?? ''}
          onChange={(e) => setForm({ ...form, definitionText: e.target.value })}
        />
      </Field>
      <Field label="Etimología">
        <Input
          value={form.etymology ?? ''}
          onChange={(e) => setForm({ ...form, etymology: e.target.value })}
        />
      </Field>
      <div className="flex justify-end">
        <Button onClick={save} disabled={create.isPending}>
          {create.isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          Crear acepción
        </Button>
      </div>
    </div>
  );
}

// ============================================================
// Zona peligrosa
// ============================================================
function DangerZone({ entryId, sourceId }: { entryId: string; sourceId: string }) {
  const del = useDeleteEntry(entryId, sourceId);
  return (
    <Card className="border-destructive/30">
      <h2 className="font-serif text-xl font-semibold flex items-center gap-2">
        <AlertTriangle size={18} className="text-destructive" />
        Zona peligrosa
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Borrar esta entrada eliminará también sus sub-entradas y todas sus acepciones y referencias.
      </p>
      <div className="mt-4">
        <Button
          variant="danger"
          onClick={() => {
            if (confirm('¿Borrar esta entrada y todas sus sub-entradas? Esta acción no se puede deshacer.')) {
              del.mutate();
            }
          }}
          disabled={del.isPending}
        >
          {del.isPending && <Loader2 size={14} className="animate-spin" />}
          <Trash2 size={14} /> Borrar entrada
        </Button>
      </div>
    </Card>
  );
}
EOF

# ================================================================
echo "[9/10] Página /sources/:id/entries/new"
cat > src/pages/new-entry.tsx <<'EOF'
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Button, Card, Field, Input, Textarea } from '@/components/ui/primitives';
import { useCreateEntry, useSource } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';

export function NewEntryPage() {
  const { id } = useParams<{ id: string }>();
  const { data: source } = useSource(id);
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
    });
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <Link to={`/sources/${id}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← Volver al diccionario
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">Nueva entrada</h1>
        {source && (
          <p className="text-sm text-muted-foreground mt-1">
            en {source.title ?? source.fileName}
          </p>
        )}
      </div>

      <Card>
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="Lema principal *">
            <Input
              autoFocus
              required
              value={form.headword}
              onChange={(e) => setForm({ ...form, headword: e.target.value })}
              placeholder="guarapo"
            />
          </Field>
          <Field label="Forma reglada (opcional)">
            <Input
              value={form.regForm}
              onChange={(e) => setForm({ ...form, regForm: e.target.value })}
              placeholder="guarapo"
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
            <Link to={`/sources/${id}`}>
              <Button type="button" variant="ghost">Cancelar</Button>
            </Link>
            <Button type="submit" disabled={!form.headword.trim() || create.isPending}>
              {create.isPending && <Loader2 size={14} className="animate-spin" />}
              Crear y editar
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
EOF

# ================================================================
echo "[10/10] Router + botones condicionales en source/entry detail"
# Router
cat > src/router.tsx <<'EOF'
import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/app-layout';
import { AdminRoute, ProtectedRoute } from '@/components/route-guards';
import { HomePage } from '@/pages/home';
import { LoginPage } from '@/pages/login';
import { SourcesPage } from '@/pages/sources';
import { SourceDetailPage } from '@/pages/source-detail';
import { SourceEditPage } from '@/pages/source-edit';
import { EntryDetailPage } from '@/pages/entry-detail';
import { EntryEditPage } from '@/pages/entry-edit';
import { NewEntryPage } from '@/pages/new-entry';
import { SearchPage } from '@/pages/search';
import { NotFoundPage } from '@/pages/not-found';
import { AdminPage } from '@/pages/admin';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'sources', element: <SourcesPage /> },
      { path: 'sources/:id', element: <SourceDetailPage /> },
      {
        path: 'sources/:id/edit',
        element: <ProtectedRoute><SourceEditPage /></ProtectedRoute>,
      },
      {
        path: 'sources/:id/entries/new',
        element: <ProtectedRoute><NewEntryPage /></ProtectedRoute>,
      },
      { path: 'entries/:id', element: <EntryDetailPage /> },
      {
        path: 'entries/:id/edit',
        element: <ProtectedRoute><EntryEditPage /></ProtectedRoute>,
      },
      { path: 'search', element: <SearchPage /> },
      {
        path: 'my-dictionaries',
        element: <ProtectedRoute><SourcesPage mine /></ProtectedRoute>,
      },
      {
        path: 'admin',
        element: <AdminRoute><AdminPage /></AdminRoute>,
      },
    ],
  },
  { path: '/login', element: <LoginPage /> },
  { path: '*', element: <NotFoundPage /> },
]);
EOF

# Source detail: botones condicionales
cat > src/pages/source-detail.tsx <<'EOF'
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft, ChevronRight, Download, Pencil, Plus, ScrollText,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useEntries, useExportSource, useSource } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';

export function SourceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page') ?? '1');
  const q = params.get('q') ?? '';
  const user = useAuthStore((s) => s.user);

  const { data: source, isLoading: loadingSource } = useSource(id);
  const { data: entries, isLoading: loadingEntries } = useEntries(id, {
    page, limit: 50, q: q || undefined,
  });
  const exp = useExportSource();

  function setPage(next: number) {
    const p = new URLSearchParams(params);
    p.set('page', String(next));
    setParams(p);
  }
  function setQuery(next: string) {
    const p = new URLSearchParams(params);
    if (next) p.set('q', next); else p.delete('q');
    p.set('page', '1');
    setParams(p);
  }

  if (loadingSource) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!source) return <p className="text-sm text-destructive">Diccionario no encontrado.</p>;

  const canEdit = user && (user.role === 'admin' || source.assignedEditorId === user.id);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link to="/sources" className="text-sm text-muted-foreground hover:text-foreground">
          ← Diccionarios
        </Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold tracking-tight">
              {source.title ?? source.fileName}
            </h1>
            {source.fullTitle && (
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{source.fullTitle}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span>{source.entryCount} entradas</span>
              <span>·</span>
              <span>{source.headwordCount} lemas</span>
              <span>·</span>
              <span>{source.senseCount} acepciones</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => exp.mutate(id!)}
              disabled={exp.isPending}
            >
              <Download size={14} /> Exportar
            </Button>
            {canEdit && (
              <>
                <Link to={`/sources/${id}/entries/new`}>
                  <Button variant="secondary" size="sm">
                    <Plus size={14} /> Nueva entrada
                  </Button>
                </Link>
                <Link to={`/sources/${id}/edit`}>
                  <Button size="sm">
                    <Pencil size={14} /> Editar
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="relative">
        <ScrollText size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filtrar entradas por lema…"
          className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </div>

      {loadingEntries && <p className="text-sm text-muted-foreground">Cargando entradas…</p>}

      {entries && (
        <>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {entries.data.length === 0 ? (
              <div className="p-12 text-center text-sm text-muted-foreground">
                No hay entradas{q ? ' que coincidan con el filtro' : ''}.
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {entries.data.map((e) => (
                  <li key={e.id}>
                    <Link
                      to={`/entries/${e.id}`}
                      className="flex items-baseline gap-4 px-5 py-3 transition hover:bg-muted/50"
                    >
                      <span className="font-serif text-lg font-medium">
                        {e.headwords.join(', ') || <em className="text-muted-foreground">—</em>}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {e.senseCount} {e.senseCount === 1 ? 'acepción' : 'acepciones'}
                      </span>
                      {e.manuallyEdited && (
                        <span className="rounded-full bg-edit-bg px-2 py-0.5 text-[10px] font-medium text-edit-fg">
                          editada
                        </span>
                      )}
                      {e.hasChildren && (
                        <span className="text-[10px] text-muted-foreground">+ sub-entradas</span>
                      )}
                      <ChevronRight size={14} className="ml-auto text-muted-foreground" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {entries.totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Página {entries.page} de {entries.totalPages} · {entries.total} entradas
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.max(1, entries.page - 1))}
                  disabled={entries.page <= 1}
                >
                  <ChevronLeft size={14} /> Anterior
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(entries.totalPages, entries.page + 1))}
                  disabled={entries.page >= entries.totalPages}
                >
                  Siguiente <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
EOF

# Entry detail: botones condicionales
cat > src/pages/entry-detail.tsx <<'EOF'
import { Link, useParams } from 'react-router-dom';
import { ArrowUpRight, MapPin, Pencil, Tag, Type } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { useEntry, useSource } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';

function Chip({
  icon: Icon, label, tone,
}: { icon: typeof Type; label: string; tone: 'gram' | 'sem' | 'geo' | 'edit' }) {
  const tones = {
    gram: 'bg-gram-bg text-gram-fg',
    sem: 'bg-sem-bg text-sem-fg',
    geo: 'bg-geo-bg text-geo-fg',
    edit: 'bg-edit-bg text-edit-fg',
  } as const;
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium', tones[tone])}>
      <Icon size={11} /> {label}
    </span>
  );
}

export function EntryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: entry, isLoading } = useEntry(id);
  const { data: source } = useSource(entry?.sourceId);
  const user = useAuthStore((s) => s.user);

  if (isLoading) return <p className="text-sm text-muted-foreground">Cargando…</p>;
  if (!entry) return <p className="text-sm text-destructive">Entrada no encontrada.</p>;

  const canEdit = user && source && (user.role === 'admin' || source.assignedEditorId === user.id);

  return (
    <div className="space-y-8 animate-fade-in">
      {source && (
        <Link to={`/sources/${source.id}`} className="text-sm text-muted-foreground hover:text-foreground">
          ← {source.title ?? source.fileName}
        </Link>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-serif text-4xl font-semibold tracking-tight">
            {entry.headwords.map((h) => h.displayForm).join(', ') || '—'}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {entry.externalId && (
              <span className="font-mono text-xs text-muted-foreground">{entry.externalId}</span>
            )}
            {entry.manuallyEdited && <Chip icon={Pencil} label="editada" tone="edit" />}
          </div>
          {entry.infoText && (
            <p className="max-w-2xl text-sm text-muted-foreground">{entry.infoText}</p>
          )}
        </div>
        {canEdit && (
          <Link to={`/entries/${entry.id}/edit`}>
            <Button size="sm">
              <Pencil size={14} /> Editar
            </Button>
          </Link>
        )}
      </div>

      <div className="space-y-6">
        {entry.senses.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Esta entrada aún no tiene acepciones.
          </div>
        )}
        {entry.senses.map((sense) => (
          <article key={sense.id} className="space-y-3 rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="grid size-6 place-items-center rounded-full bg-muted text-[11px]">
                {sense.senseNumber}
              </span>
              Acepción
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {sense.grammaticalCategory && <Chip icon={Type} label={sense.grammaticalCategory} tone="gram" />}
              {sense.semanticCategory && <Chip icon={Tag} label={sense.semanticCategory} tone="sem" />}
              {sense.geographicUsage && <Chip icon={MapPin} label={sense.geographicUsage} tone="geo" />}
            </div>
            {sense.definitionText && (
              <p className="font-serif text-lg leading-relaxed">{sense.definitionText}</p>
            )}
            {sense.etymology && (
              <p className="text-sm italic text-muted-foreground">Etim.: {sense.etymology}</p>
            )}
            {sense.crossReferences.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium text-muted-foreground">Ver también:</span>
                {sense.crossReferences.map((ref, i) => (
                  <span key={`${ref.text}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-ref-bg px-2.5 py-1 text-xs font-medium text-ref-fg">
                    {ref.text} <ArrowUpRight size={11} />
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>

      {entry.children.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-serif text-xl font-semibold">Sub-entradas</h2>
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {entry.children.map((child) => (
              <li key={child.id}>
                <Link to={`/entries/${child.id}`} className="flex items-center justify-between px-5 py-3 text-sm transition hover:bg-muted/50">
                  <span className="font-serif">{child.displayForm || '—'}</span>
                  <ArrowUpRight size={14} className="text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
EOF

echo
echo "================================================================"
echo "  LISTO"
echo "================================================================"
cat <<'EOF'

Arranca:

  npm run dev

Rutas nuevas:
  /admin                     Panel admin (Importar XML / Usuarios / Diccionarios)
  /sources/:id/edit          Editar metadatos del diccionario
  /sources/:id/entries/new   Crear entrada
  /entries/:id/edit          Editar entrada completa

Flujo de prueba sugerido:

  1) Login como admin (admin@ill.cu / admin123)
  2) Ir a /admin
     → Tab "Importar XML": sube el XDXF de García de Arbolena. Verás
       las 4 stats: Created / Updated / Skipped / Duración.
     → Tab "Usuarios": crea un editor (editor@ill.cu / editor123).
     → Tab "Diccionarios": asigna el editor al diccionario recién
       importado con el dropdown. Prueba también el botón borrar
       (pide confirmación).
  3) Ir a /sources, entrar al diccionario → "Nueva entrada" aparece
     si eres admin o editor asignado.
  4) Click "Nueva entrada" → crea "test-lema". Te lleva a
     /entries/:id/edit con el formulario completo.
  5) En el editor:
     - Edita el infoText y pulsa Guardar.
     - Añade un segundo lema al mismo entry.
     - Añade una acepción: prueba "verbo" + "temperatura" + "Cuba",
       definición "Entibiar."
     - Borra un lema con la X roja.
     - Borra la acepción desde el botón de la cabecera.
  6) Vuelve a la entrada → verás los cambios renderizados con sus
     chips semánticos.
  7) Logout → Login como editor@ill.cu. Solo puede editar los
     diccionarios que le asignaste. En "Mis diccionarios" aparecen.
  8) Como editor, intenta /admin → redirect a /. Como admin,
     /admin funciona.

Limitaciones conocidas (a resolver en F3):

  ⚠️ Categorías (gramatical/semántica/geográfica) son campos de texto
     libre. El backend hace upsert automático, así que un typo crea
     una categoría nueva. Si quieres dropdown con valores existentes,
     añadimos GET /lexicon/categories en una migración pequeña.

  ⚠️ No se puede borrar una referencia cruzada individualmente desde
     la UI porque el DTO público de /entries/:id expone el
     targetHeadwordId, no el refId. El backend tiene el endpoint
     DELETE /lexicon/cross-references/:refId listo; hay que añadir
     el id al DTO SenseDto.crossReferences en el backend (2 min).

  ⚠️ No hay drag & drop de orden para headwords/senses. El orden se
     controla por senseNumber (editable) y por position (editable
     en el formulario, no en UI actual).

Siguiente sprint (F3): import masivo, búsqueda avanzada con filtros,
o pulir las dos limitaciones de arriba. Dime qué prefieres.

EOF