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

  const [form, setForm] = useState({ email: '', password: '', role: 'editor' as 'admin' | 'editor' | 'invitado' });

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
              onChange={(e) => setForm({ ...form, role: e.target.value as 'admin' | 'editor' | 'invitado' })}
            >
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
              <option value="invitado">Invitado</option>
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
