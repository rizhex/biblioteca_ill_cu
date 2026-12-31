import { useState, type FormEvent } from 'react';
import { Loader2, Pencil, UserPlus, X } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { Button, Card, Field, Input, Select } from '@/components/ui/primitives';
import {
  useCreateUser,
  useToggleUserActive,
  useUsers,
} from '@/features/auth/hooks';
import { useAuthStore } from '@/stores/auth.store';
import { PROJECTS, usersApi, type UserListItem } from '@/features/auth/api';

const ROLE_OPTIONS_SUPER: UserListItem['role'][] = [
  'admin', 'editor', 'invitado', 'super_admin',
];
const ROLE_OPTIONS_ADMIN: UserListItem['role'][] = ['editor', 'invitado'];

export function UsersTab() {
  const { data: users = [], isLoading, refetch } = useUsers();
  const create = useCreateUser();
  const toggle = useToggleUserActive();
  const update = useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: Parameters<typeof usersApi.update>[1] }) =>
      usersApi.update(id, patch),
    onSuccess: () => { refetch(); },
  });
  const me = useAuthStore((s) => s.user);
  const isSuper = me?.role === 'super_admin';

  const [form, setForm] = useState({
    email: '',
    password: '',
    role: 'editor' as UserListItem['role'],
    project: PROJECTS[0] as string,
  });
  const [filterProject, setFilterProject] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{ role: UserListItem['role']; project: string }>({
    role: 'editor',
    project: PROJECTS[0],
  });

  const roleOptions = isSuper ? ROLE_OPTIONS_SUPER : ROLE_OPTIONS_ADMIN;

  const visibleUsers =
    isSuper && filterProject
      ? users.filter((u) => u.project === filterProject)
      : users;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const payload: {
      email: string;
      password: string;
      role: UserListItem['role'];
      project?: string | null;
    } = { email: form.email, password: form.password, role: form.role };
    if (isSuper && form.role !== 'super_admin') {
      payload.project = form.project;
    }
    create.mutate(payload, {
      onSuccess: () => setForm({ ...form, email: '', password: '' }),
    });
  }

  function startEdit(u: UserListItem) {
    setEditingId(u.id);
    setEditForm({ role: u.role, project: u.project ?? PROJECTS[0] });
  }

  function saveEdit(id: string) {
    const patch: { role: UserListItem['role']; project?: string | null } = {
      role: editForm.role,
    };
    if (editForm.role !== 'super_admin') {
      patch.project = editForm.project;
    }
    update.mutate({ id, patch }, { onSuccess: () => setEditingId(null) });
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
              onChange={(e) =>
                setForm({ ...form, role: e.target.value as UserListItem['role'] })
              }
            >
              {roleOptions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </Select>
          </Field>
          {isSuper && form.role !== 'super_admin' && (
            <Field label="Proyecto">
              <Select
                value={form.project}
                onChange={(e) => setForm({ ...form, project: e.target.value })}
              >
                {PROJECTS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </Select>
            </Field>
          )}
          <div className="md:col-span-4 flex justify-end">
            <Button type="submit" disabled={create.isPending}>
              {create.isPending && <Loader2 size={16} className="animate-spin" />}
              Crear usuario
            </Button>
          </div>
        </form>
        {!isSuper && (
          <p className="mt-2 text-xs text-muted-foreground">
            Como administrador de proyecto, solo puedes crear editores e invitados en tu proyecto
            ({me?.project ?? '—'}).
          </p>
        )}
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-xl font-semibold">Usuarios existentes</h2>
          {isSuper && (
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">Proyecto:</span>
              <Select
                value={filterProject}
                onChange={(e) => setFilterProject(e.target.value)}
                className="w-auto"
              >
                <option value="">Todos</option>
                {PROJECTS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </Select>
            </div>
          )}
        </div>

        {isLoading ? (
          <p className="mt-3 text-sm text-muted-foreground">Cargando…</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {visibleUsers.map((u) => {
              const isEditing = editingId === u.id;
              return (
                <li key={u.id} className="py-3">
                  {isEditing ? (
                    <div className="flex flex-wrap items-end gap-2">
                      <div className="font-medium flex-1 min-w-[200px]">{u.email}</div>
                      <Field label="Rol">
                        <Select
                          value={editForm.role}
                          onChange={(e) =>
                            setEditForm({ ...editForm, role: e.target.value as UserListItem['role'] })
                          }
                        >
                          {ROLE_OPTIONS_SUPER.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </Select>
                      </Field>
                      {editForm.role !== 'super_admin' && (
                        <Field label="Proyecto">
                          <Select
                            value={editForm.project}
                            onChange={(e) => setEditForm({ ...editForm, project: e.target.value })}
                          >
                            {PROJECTS.map((p) => (
                              <option key={p} value={p}>{p}</option>
                            ))}
                          </Select>
                        </Field>
                      )}
                      <Button
                        size="sm"
                        onClick={() => saveEdit(u.id)}
                        disabled={update.isPending}
                      >
                        {update.isPending && <Loader2 size={14} className="animate-spin" />}
                        Guardar
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingId(null)}
                      >
                        <X size={14} />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium">{u.email}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="rounded-full bg-primary/10 px-2 py-0.5 font-semibold uppercase tracking-wider text-primary">
                            {u.role}
                          </span>
                          {u.project && (
                            <span className="rounded-full bg-muted px-2 py-0.5 font-mono text-foreground/70">
                              {u.project}
                            </span>
                          )}
                          {!u.isActive && (
                            <span className="rounded-full bg-destructive/10 px-2 py-0.5 font-semibold uppercase tracking-wider text-destructive">
                              inactivo
                            </span>
                          )}
                        </div>
                      </div>
                      {isSuper && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => startEdit(u)}
                          title="Editar rol / proyecto"
                        >
                          <Pencil size={14} />
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant={u.isActive ? 'outline' : 'primary'}
                        onClick={() => toggle.mutate(u.id)}
                        disabled={toggle.isPending || u.id === me?.id}
                        title={
                          u.id === me?.id
                            ? 'No puedes desactivar tu propia cuenta'
                            : undefined
                        }
                      >
                        {u.isActive ? 'Desactivar' : 'Activar'}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
