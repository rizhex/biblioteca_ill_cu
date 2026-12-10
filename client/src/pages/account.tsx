import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { ArrowLeft, KeyRound, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { useChangePassword } from '@/features/auth/hooks';
import { Button, Card, Field, Input } from '@/components/ui/primitives';

const schema = z
  .object({
    currentPassword: z.string().min(6, 'Mínimo 6 caracteres'),
    newPassword: z.string().min(6, 'Mínimo 6 caracteres'),
    confirmPassword: z.string().min(6, 'Mínimo 6 caracteres'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: 'Las contraseñas no coinciden',
    path: ['confirmPassword'],
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: 'La nueva contraseña debe ser distinta de la actual',
    path: ['newPassword'],
  });

type FormValues = z.infer<typeof schema>;

export function AccountPage() {
  const user = useAuthStore((s) => s.user);
  const changePassword = useChangePassword();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  function onSubmit(v: FormValues) {
    changePassword.mutate(
      { currentPassword: v.currentPassword, newPassword: v.newPassword },
      { onSuccess: () => reset() },
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 animate-fade-in">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={14} /> Volver
        </Link>
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight">Mi cuenta</h1>
        <p className="mt-1 text-muted-foreground">Gestiona tu cuenta y tu contraseña.</p>
      </div>

      <Card>
        <h2 className="font-serif text-xl font-semibold">Información</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">Email</dt>
            <dd className="mt-0.5 font-medium">{user?.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Rol</dt>
            <dd className="mt-0.5">
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-primary">
                {user?.role}
              </span>
            </dd>
          </div>
        </dl>
      </Card>

      <Card>
        <h2 className="flex items-center gap-2 font-serif text-xl font-semibold">
          <KeyRound size={18} /> Cambiar contraseña
        </h2>
        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-3">
          <Field label="Contraseña actual" error={errors.currentPassword?.message}>
            <Input type="password" autoComplete="current-password" {...register('currentPassword')} />
          </Field>
          <Field label="Nueva contraseña" error={errors.newPassword?.message}>
            <Input type="password" autoComplete="new-password" {...register('newPassword')} />
          </Field>
          <Field label="Confirmar nueva contraseña" error={errors.confirmPassword?.message}>
            <Input type="password" autoComplete="new-password" {...register('confirmPassword')} />
          </Field>
          <div className="flex justify-end">
            <Button type="submit" disabled={changePassword.isPending}>
              {changePassword.isPending && <Loader2 size={14} className="animate-spin" />}
              Cambiar contraseña
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
