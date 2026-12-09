import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, Navigate } from 'react-router-dom';
import { z } from 'zod';
import { BookOpen, Loader2 } from 'lucide-react';
import { useLogin } from '@/features/auth/hooks';
import { useAuthStore } from '@/stores/auth.store';

const schema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const token = useAuthStore((s) => s.token);
  const login = useLogin();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  if (token) return <Navigate to="/" replace />;

  return (
    <div className="grid min-h-screen place-items-center bg-background p-6">
      <div className="w-full max-w-md animate-fade-in">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 grid size-12 place-items-center rounded-xl bg-primary text-primary-foreground">
            <BookOpen size={22} />
          </div>
          <h1 className="font-serif text-3xl font-semibold tracking-tight">TLcu</h1>
          <p className="mt-1 text-sm text-muted-foreground">Tesoro Lexicográfico de Cuba</p>
        </div>

        <form
          onSubmit={handleSubmit((v) => login.mutate(v))}
          className="space-y-4 rounded-xl border border-border bg-card p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold">Iniciar sesión</h2>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Correo electrónico</label>
            <input
              type="email"
              autoComplete="email"
              placeholder="admin@ill.cu"
              {...register('email')}
              className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
            {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium">Contraseña</label>
            <input
              type="password"
              autoComplete="current-password"
              {...register('password')}
              className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/20"
            />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={login.isPending}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary text-sm font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
          >
            {login.isPending && <Loader2 size={16} className="animate-spin" />}
            {login.isPending ? 'Entrando…' : 'Entrar'}
          </button>

          <p className="text-center text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground hover:underline">
              ← Volver al inicio
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
