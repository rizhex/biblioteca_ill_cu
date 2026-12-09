#!/usr/bin/env bash
set -euo pipefail

if [ ! -f package.json ] || ! grep -q '"name": "client"' package.json; then
  echo "⚠️  Ejecuta desde la carpeta 'client/' del frontend."
  exit 1
fi

echo "================================================================"
echo "  Frontend F1 — layout, auth, router, páginas base"
echo "================================================================"

echo "[1/12] Configurando Vite alias @/"
cat > vite.config.ts <<'EOF'
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: { port: 5173 },
});
EOF

echo "[2/12] Añadiendo paths al tsconfig"
# Añade baseUrl + paths al tsconfig.app.json (o tsconfig.json si no existe)
TARGET=tsconfig.app.json
[ -f "$TARGET" ] || TARGET=tsconfig.json
if grep -q '"@/\*"' "$TARGET" 2>/dev/null; then
  echo "  → paths ya configurados en $TARGET"
else
  awk '
    { print }
    /"compilerOptions"[[:space:]]*:[[:space:]]*\{/ {
      print "    \"baseUrl\": \".\","
      print "    \"paths\": { \"@/*\": [\"./src/*\"] },"
    }
  ' "$TARGET" > "$TARGET.tmp" && mv "$TARGET.tmp" "$TARGET"
  echo "  → paths añadidos a $TARGET"
fi

echo "[3/12] Creando estructura de carpetas"
mkdir -p \
  src/stores \
  src/features/auth \
  src/features/lexicon \
  src/components/layout \
  src/pages

echo "[4/12] Auth store (Zustand + persist)"
cat > src/stores/auth.store.ts <<'EOF'
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type UserRole = 'admin' | 'editor';

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

interface AuthState {
  token: string | null;
  user: AuthUser | null;
  setAuth: (token: string, user: AuthUser) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      setAuth: (token, user) => set({ token, user }),
      clearAuth: () => set({ token: null, user: null }),
    }),
    { name: 'tlcu-auth' },
  ),
);
EOF

echo "[5/12] API client + Query client"
cat > src/lib/api.ts <<'EOF'
import { useAuthStore } from '@/stores/auth.store';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    public body: unknown,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;

  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && typeof options.body === 'string') {
    headers.set('Content-Type', 'application/json');
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let body: unknown = null;
    try { body = await res.json(); } catch { /* no json */ }

    if (res.status === 401) {
      // Token expirado o usuario desactivado → limpiar sesión
      useAuthStore.getState().clearAuth();
    }

    const message =
      (body as { message?: string | string[] })?.message;
    const flat = Array.isArray(message) ? message.join(', ') : message;
    throw new ApiError(res.status, body, flat ?? `HTTP ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  const ct = res.headers.get('content-type') ?? '';
  if (ct.includes('application/json')) return (await res.json()) as T;
  return (await res.text()) as T;
}
EOF

cat > src/lib/query-client.ts <<'EOF'
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        const status = (error as { status?: number })?.status;
        if (status && status >= 400 && status < 500) return false;
        return failureCount < 2;
      },
      refetchOnWindowFocus: false,
    },
  },
});
EOF

echo "[6/12] Feature: auth (api + hooks)"
cat > src/features/auth/api.ts <<'EOF'
import { api } from '@/lib/api';
import type { AuthUser } from '@/stores/auth.store';

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export const authApi = {
  login: (email: string, password: string) =>
    api<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  me: () => api<AuthUser>('/auth/me'),

  changePassword: (currentPassword: string, newPassword: string) =>
    api<{ changed: true }>('/auth/me/password', {
      method: 'PATCH',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};
EOF

cat > src/features/auth/hooks.ts <<'EOF'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { authApi } from './api';
import { useAuthStore } from '@/stores/auth.store';

export function useLogin() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      authApi.login(email, password),
    onSuccess: (data) => {
      setAuth(data.accessToken, data.user);
      queryClient.invalidateQueries();
      toast.success(`Bienvenido, ${data.user.email}`);
      navigate('/', { replace: true });
    },
    onError: (error: { message?: string }) => {
      toast.error(error.message ?? 'No se pudo iniciar sesión');
    },
  });
}

export function useLogout() {
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return () => {
    clearAuth();
    queryClient.clear();
    toast.success('Sesión cerrada');
    navigate('/login', { replace: true });
  };
}

/** Valida el token contra el backend al montar la app. */
export function useMe() {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ['auth', 'me'],
    queryFn: authApi.me,
    enabled: !!token,
    staleTime: 60_000,
    retry: false,
  });
}
EOF

echo "[7/12] Feature: lexicon (types + api + hooks)"
cat > src/features/lexicon/types.ts <<'EOF'
export interface SourceListItem {
  id: string;
  title: string | null;
  fullTitle: string | null;
  fileName: string | null;
  assignedEditorId: string | null;
  entryCount: number;
  headwordCount: number;
  senseCount: number;
  createdAt: string;
}

export interface SourceDetail extends SourceListItem {
  publisher: string | null;
  publishingPlace: string | null;
  publishingDate: string | null;
  dictEdition: string | null;
  dictSrcUrl: string | null;
  geoIso: string | null;
  remarks: string | null;
  description: string | null;
}

export interface EntryListItem {
  id: string;
  externalId: string | null;
  headwords: string[];
  infoText: string | null;
  senseCount: number;
  manuallyEdited: boolean;
  hasChildren: boolean;
}

export interface PaginatedEntries {
  data: EntryListItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface HeadwordDto {
  id: string;
  displayForm: string;
  regForm: string | null;
}

export interface CrossReferenceDto {
  text: string;
  targetHeadwordId: string | null;
}

export interface SenseDto {
  id: string;
  senseNumber: number;
  grammaticalCategory: string | null;
  semanticCategory: string | null;
  geographicUsage: string | null;
  definitionText: string | null;
  etymology: string | null;
  crossReferences: CrossReferenceDto[];
}

export interface EntryDetail {
  id: string;
  sourceId: string;
  externalId: string | null;
  parentId: string | null;
  headwords: HeadwordDto[];
  infoText: string | null;
  senses: SenseDto[];
  children: Array<{ id: string; displayForm: string }>;
  manuallyEdited: boolean;
}

export interface SearchResult {
  headwordId: string;
  entryId: string;
  displayForm: string;
  similarity: number;
}
EOF

cat > src/features/lexicon/api.ts <<'EOF'
import { api } from '@/lib/api';
import type {
  EntryDetail,
  PaginatedEntries,
  SearchResult,
  SourceDetail,
  SourceListItem,
} from './types';

export const lexiconApi = {
  listSources: () => api<SourceListItem[]>('/lexicon/sources'),

  getSource: (id: string) => api<SourceDetail>(`/lexicon/sources/${id}`),

  listEntries: (sourceId: string, params: { page?: number; limit?: number; q?: string }) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.q) qs.set('q', params.q);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return api<PaginatedEntries>(`/lexicon/sources/${sourceId}/entries${suffix}`);
  },

  getEntry: (id: string) => api<EntryDetail>(`/lexicon/entries/${id}`),

  search: (q: string, limit = 20) =>
    api<SearchResult[]>(`/lexicon/search?q=${encodeURIComponent(q)}&limit=${limit}`),

  autocomplete: (q: string, limit = 8) =>
    api<Array<{ id: string; entryId: string; displayForm: string }>>(
      `/lexicon/autocomplete?q=${encodeURIComponent(q)}&limit=${limit}`,
    ),

  myAssignments: () => api<SourceListItem[]>('/lexicon/me/assignments'),
};
EOF

cat > src/features/lexicon/hooks.ts <<'EOF'
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { lexiconApi } from './api';

export function useSources() {
  return useQuery({
    queryKey: ['lexicon', 'sources'],
    queryFn: lexiconApi.listSources,
  });
}

export function useSource(id: string | undefined) {
  return useQuery({
    queryKey: ['lexicon', 'source', id],
    queryFn: () => lexiconApi.getSource(id!),
    enabled: !!id,
  });
}

export function useEntries(
  sourceId: string | undefined,
  params: { page: number; limit: number; q?: string },
) {
  return useQuery({
    queryKey: ['lexicon', 'entries', sourceId, params],
    queryFn: () => lexiconApi.listEntries(sourceId!, params),
    enabled: !!sourceId,
    placeholderData: keepPreviousData,
  });
}

export function useEntry(id: string | undefined) {
  return useQuery({
    queryKey: ['lexicon', 'entry', id],
    queryFn: () => lexiconApi.getEntry(id!),
    enabled: !!id,
  });
}

export function useSearch(q: string, limit = 20) {
  return useQuery({
    queryKey: ['lexicon', 'search', q, limit],
    queryFn: () => lexiconApi.search(q, limit),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  });
}

export function useMyAssignments() {
  return useQuery({
    queryKey: ['lexicon', 'me', 'assignments'],
    queryFn: lexiconApi.myAssignments,
  });
}
EOF

echo "[8/12] Layout: header + sidebar + app-layout"
cat > src/components/layout/header.tsx <<'EOF'
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, LogOut, Search as SearchIcon, User as UserIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { useLogout } from '@/features/auth/hooks';

export function Header() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    navigate(`/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur">
      <div className="flex h-16 items-center gap-4 px-6">
        <Link to="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-80">
          <div className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <BookOpen size={18} />
          </div>
          <div className="hidden sm:block">
            <div className="text-base font-semibold tracking-tight">TLcu</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Tesoro Lexicográfico
            </div>
          </div>
        </Link>

        <form onSubmit={onSearch} className="flex-1 max-w-xl">
          <div className="relative">
            <SearchIcon
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar lema (admite erratas)…"
              className="h-9 w-full rounded-md border border-border bg-muted/50 pl-9 pr-3 text-sm outline-none transition focus:border-ring focus:bg-card focus:ring-2 focus:ring-ring/20"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <div className="hidden md:flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm">
                <UserIcon size={14} className="text-muted-foreground" />
                <span className="font-medium">{user.email}</span>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                  {user.role}
                </span>
              </div>
              <button
                onClick={logout}
                className="grid size-9 place-items-center rounded-md border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground"
                title="Cerrar sesión"
              >
                <LogOut size={16} />
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
            >
              Iniciar sesión
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
EOF

cat > src/components/layout/sidebar.tsx <<'EOF'
import { NavLink } from 'react-router-dom';
import {
  BookMarked, BookOpen, Home, LibraryBig, ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
  roles?: Array<'admin' | 'editor'>;
}

const items: NavItem[] = [
  { to: '/', label: 'Inicio', icon: Home, end: true },
  { to: '/sources', label: 'Diccionarios', icon: LibraryBig },
  { to: '/my-dictionaries', label: 'Mis diccionarios', icon: BookMarked, roles: ['editor', 'admin'] },
  { to: '/admin', label: 'Administración', icon: ShieldCheck, roles: ['admin'] },
];

export function Sidebar() {
  const user = useAuthStore((s) => s.user);
  const visible = items.filter((it) => !it.roles || (user && it.roles.includes(user.role)));

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-border bg-muted/40 p-4">
      <div className="mb-6 flex items-center gap-2 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <BookOpen size={14} />
        Navegación
      </div>
      <nav className="space-y-1">
        {visible.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.end}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-foreground/70 hover:bg-muted hover:text-foreground',
              )
            }
          >
            <it.icon size={16} />
            {it.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
EOF

cat > src/components/layout/app-layout.tsx <<'EOF'
import { Outlet } from 'react-router-dom';
import { Header } from './header';
import { Sidebar } from './sidebar';

export function AppLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="flex min-h-[calc(100vh-4rem)]">
        <Sidebar />
        <main className="flex-1 min-w-0 px-6 py-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
EOF

echo "[9/12] Route guards"
cat > src/components/route-guards.tsx <<'EOF'
import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuthStore } from '@/stores/auth.store';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children}</>;
}

export function AdminRoute({ children }: { children: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return <>{children}</>;
}
EOF

echo "[10/12] Páginas"
# --- HOME ---
cat > src/pages/home.tsx <<'EOF'
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, LibraryBig, Sparkles, Type } from 'lucide-react';
import { useSources } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';

function Stat({ label, value, icon: Icon }: { label: string; value: number | string; icon: typeof BookOpen }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between text-muted-foreground">
        <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
        <Icon size={16} />
      </div>
      <div className="mt-2 font-serif text-3xl font-semibold">{value}</div>
    </div>
  );
}

export function HomePage() {
  const { data: sources = [], isLoading } = useSources();
  const user = useAuthStore((s) => s.user);

  const totalEntries = sources.reduce((acc, s) => acc + s.entryCount, 0);
  const totalSenses = sources.reduce((acc, s) => acc + s.senseCount, 0);

  return (
    <div className="space-y-12 animate-fade-in">
      <section className="space-y-4 pt-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles size={12} />
          Tesoro Lexicográfico de Cuba
        </div>
        <h1 className="font-serif text-4xl font-semibold tracking-tight md:text-5xl">
          Un diccionario vivo, abierto y editable.
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Consulta, edita y exporta el léxico cubano en formato XDXF. Compatible con TLEAM.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/sources"
            className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
          >
            Explorar diccionarios
            <ArrowRight size={16} />
          </Link>
          {!user && (
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-5 py-2.5 text-sm font-medium transition hover:bg-muted"
            >
              Iniciar sesión
            </Link>
          )}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Stat label="Diccionarios" value={isLoading ? '…' : sources.length} icon={LibraryBig} />
        <Stat label="Entradas" value={isLoading ? '…' : totalEntries} icon={BookOpen} />
        <Stat label="Acepciones" value={isLoading ? '…' : totalSenses} icon={Type} />
      </section>

      {sources.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-2xl font-semibold">Diccionarios disponibles</h2>
            <Link to="/sources" className="text-sm font-medium text-primary hover:underline">
              Ver todos →
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {sources.slice(0, 4).map((s) => (
              <Link
                key={s.id}
                to={`/sources/${s.id}`}
                className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-md"
              >
                <div className="font-serif text-xl font-semibold group-hover:text-primary">
                  {s.title ?? s.fileName ?? 'Diccionario sin título'}
                </div>
                {s.fullTitle && (
                  <div className="mt-1 text-sm text-muted-foreground line-clamp-2">
                    {s.fullTitle}
                  </div>
                )}
                <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{s.entryCount} entradas</span>
                  <span>·</span>
                  <span>{s.senseCount} acepciones</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
EOF

# --- LOGIN ---
cat > src/pages/login.tsx <<'EOF'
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
EOF

# --- SOURCES ---
cat > src/pages/sources.tsx <<'EOF'
import { Link } from 'react-router-dom';
import { LibraryBig } from 'lucide-react';
import { useSources, useMyAssignments } from '@/features/lexicon/hooks';
import { useAuthStore } from '@/stores/auth.store';

interface Props {
  mine?: boolean;
}

export function SourcesPage({ mine = false }: Props) {
  const user = useAuthStore((s) => s.user);
  const allQuery = useSources();
  const mineQuery = useMyAssignments();

  const query = mine ? mineQuery : allQuery;
  const { data: sources = [], isLoading, error } = query;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">
          {mine ? 'Mis diccionarios' : 'Diccionarios'}
        </h1>
        <p className="mt-1 text-muted-foreground">
          {mine
            ? 'Diccionarios que tienes asignados para editar.'
            : 'Todos los diccionarios del tesoro lexicográfico.'}
        </p>
      </div>

      {isLoading && <div className="text-sm text-muted-foreground">Cargando…</div>}

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {(error as { message?: string }).message ?? 'Error al cargar diccionarios'}
        </div>
      )}

      {!isLoading && sources.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <LibraryBig className="mx-auto mb-3 text-muted-foreground" size={32} />
          <p className="text-sm text-muted-foreground">
            {mine
              ? 'Aún no tienes diccionarios asignados.'
              : 'No hay diccionarios importados todavía.'}
          </p>
          {user?.role === 'admin' && !mine && (
            <Link
              to="/admin"
              className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
            >
              Ir al panel de administración →
            </Link>
          )}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {sources.map((s) => (
          <Link
            key={s.id}
            to={`/sources/${s.id}`}
            className="group rounded-xl border border-border bg-card p-6 transition hover:border-primary/40 hover:shadow-md"
          >
            <div className="font-serif text-xl font-semibold group-hover:text-primary">
              {s.title ?? s.fileName ?? 'Diccionario sin título'}
            </div>
            {s.fullTitle && (
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{s.fullTitle}</p>
            )}
            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
              <div>
                <div className="font-serif text-lg font-semibold">{s.entryCount}</div>
                <div className="text-muted-foreground">entradas</div>
              </div>
              <div>
                <div className="font-serif text-lg font-semibold">{s.headwordCount}</div>
                <div className="text-muted-foreground">lemas</div>
              </div>
              <div>
                <div className="font-serif text-lg font-semibold">{s.senseCount}</div>
                <div className="text-muted-foreground">acepciones</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
EOF

# --- SOURCE DETAIL ---
cat > src/pages/source-detail.tsx <<'EOF'
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pencil, ScrollText } from 'lucide-react';
import { useEntries, useSource } from '@/features/lexicon/hooks';

export function SourceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [params, setParams] = useSearchParams();

  const page = Number(params.get('page') ?? '1');
  const q = params.get('q') ?? '';

  const { data: source, isLoading: loadingSource } = useSource(id);
  const { data: entries, isLoading: loadingEntries } = useEntries(id, {
    page,
    limit: 50,
    q: q || undefined,
  });

  function setPage(next: number) {
    const p = new URLSearchParams(params);
    p.set('page', String(next));
    setParams(p);
  }

  function setQuery(next: string) {
    const p = new URLSearchParams(params);
    if (next) p.set('q', next);
    else p.delete('q');
    p.set('page', '1');
    setParams(p);
  }

  if (loadingSource) return <div className="text-sm text-muted-foreground">Cargando…</div>;
  if (!source) return <div className="text-sm text-destructive">Diccionario no encontrado.</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <Link
          to="/sources"
          className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          ← Diccionarios
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-4">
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
              {source.publisher && (
                <>
                  <span>·</span>
                  <span>{source.publisher}</span>
                </>
              )}
            </div>
          </div>
          <Link
            to={`/sources/${id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium transition hover:bg-muted"
            title="Editar diccionario"
          >
            <Pencil size={14} />
            Editar
          </Link>
        </div>
      </div>

      <div className="relative">
        <ScrollText
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filtrar entradas por lema…"
          className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
      </div>

      {loadingEntries && <div className="text-sm text-muted-foreground">Cargando entradas…</div>}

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
                <button
                  onClick={() => setPage(Math.max(1, entries.page - 1))}
                  disabled={entries.page <= 1}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-1.5 transition hover:bg-muted disabled:opacity-40"
                >
                  <ChevronLeft size={14} /> Anterior
                </button>
                <button
                  onClick={() => setPage(Math.min(entries.totalPages, entries.page + 1))}
                  disabled={entries.page >= entries.totalPages}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-1.5 transition hover:bg-muted disabled:opacity-40"
                >
                  Siguiente <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
EOF

# --- ENTRY DETAIL ---
cat > src/pages/entry-detail.tsx <<'EOF'
import { Link, useParams } from 'react-router-dom';
import {
  ArrowUpRight, MapPin, Pencil, Tag, Type,
} from 'lucide-react';
import { useEntry, useSource } from '@/features/lexicon/hooks';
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
      <Icon size={11} />
      {label}
    </span>
  );
}

export function EntryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: entry, isLoading } = useEntry(id);
  const { data: source } = useSource(entry?.sourceId);

  if (isLoading) return <div className="text-sm text-muted-foreground">Cargando…</div>;
  if (!entry) return <div className="text-sm text-destructive">Entrada no encontrada.</div>;

  return (
    <div className="space-y-8 animate-fade-in">
      {source && (
        <Link
          to={`/sources/${source.id}`}
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          ← {source.title ?? source.fileName}
        </Link>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <h1 className="font-serif text-4xl font-semibold tracking-tight">
            {entry.headwords.map((h) => h.displayForm).join(', ')}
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
        <Link
          to={`/entries/${entry.id}/edit`}
          className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium transition hover:bg-muted"
        >
          <Pencil size={14} />
          Editar
        </Link>
      </div>

      <div className="space-y-6">
        {entry.senses.length === 0 && (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Esta entrada aún no tiene acepciones.
          </div>
        )}
        {entry.senses.map((sense) => (
          <article
            key={sense.id}
            className="space-y-3 rounded-xl border border-border bg-card p-6"
          >
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span className="grid size-6 place-items-center rounded-full bg-muted text-[11px]">
                {sense.senseNumber}
              </span>
              Acepción
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {sense.grammaticalCategory && (
                <Chip icon={Type} label={sense.grammaticalCategory} tone="gram" />
              )}
              {sense.semanticCategory && (
                <Chip icon={Tag} label={sense.semanticCategory} tone="sem" />
              )}
              {sense.geographicUsage && (
                <Chip icon={MapPin} label={sense.geographicUsage} tone="geo" />
              )}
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
                  <span
                    key={`${ref.text}-${i}`}
                    className="inline-flex items-center gap-1 rounded-full bg-ref-bg px-2.5 py-1 text-xs font-medium text-ref-fg"
                  >
                    {ref.text}
                    <ArrowUpRight size={11} />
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
                <Link
                  to={`/entries/${child.id}`}
                  className="flex items-center justify-between px-5 py-3 text-sm transition hover:bg-muted/50"
                >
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

# --- SEARCH ---
cat > src/pages/search.tsx <<'EOF'
import { Link, useSearchParams } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useSearch } from '@/features/lexicon/hooks';

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const [draft, setDraft] = useState(q);

  const { data: results = [], isLoading, isFetching } = useSearch(q);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const p = new URLSearchParams();
    if (draft.trim()) p.set('q', draft.trim());
    setParams(p);
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">Búsqueda</h1>
        <p className="mt-1 text-muted-foreground">
          Búsqueda difusa: tolera erratas y variantes ortográficas.
        </p>
      </div>

      <form onSubmit={onSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <SearchIcon
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            autoFocus
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Escribe un lema…"
            className="h-11 w-full rounded-md border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
          />
        </div>
        <button
          type="submit"
          className="rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
        >
          Buscar
        </button>
      </form>

      {!q && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
          Escribe al menos 2 caracteres para empezar.
        </div>
      )}

      {q && isLoading && <div className="text-sm text-muted-foreground">Buscando…</div>}

      {q && !isLoading && results.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
          Sin resultados para <strong className="text-foreground">"{q}"</strong>.
        </div>
      )}

      {results.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {results.map((r) => (
            <li key={r.headwordId}>
              <Link
                to={`/entries/${r.entryId}`}
                className="flex items-center justify-between px-5 py-3 transition hover:bg-muted/50"
              >
                <span className="font-serif text-lg">{r.displayForm}</span>
                <span className="text-xs text-muted-foreground">
                  similitud {(r.similarity * 100).toFixed(0)}%
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {isFetching && !isLoading && (
        <div className="text-xs text-muted-foreground">Actualizando…</div>
      )}
    </div>
  );
}
EOF

# --- NOT FOUND ---
cat > src/pages/not-found.tsx <<'EOF'
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-background p-6 text-center">
      <div>
        <div className="font-serif text-7xl font-semibold text-primary">404</div>
        <p className="mt-3 text-muted-foreground">La página que buscas no existe.</p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
        >
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
EOF

echo "[11/12] Router + main.tsx"
cat > src/router.tsx <<'EOF'
import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/app-layout';
import { ProtectedRoute } from '@/components/route-guards';
import { HomePage } from '@/pages/home';
import { LoginPage } from '@/pages/login';
import { SourcesPage } from '@/pages/sources';
import { SourceDetailPage } from '@/pages/source-detail';
import { EntryDetailPage } from '@/pages/entry-detail';
import { SearchPage } from '@/pages/search';
import { NotFoundPage } from '@/pages/not-found';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'sources', element: <SourcesPage /> },
      { path: 'sources/:id', element: <SourceDetailPage /> },
      { path: 'entries/:id', element: <EntryDetailPage /> },
      { path: 'search', element: <SearchPage /> },
      {
        path: 'my-dictionaries',
        element: (
          <ProtectedRoute>
            <SourcesPage mine />
          </ProtectedRoute>
        ),
      },
    ],
  },
  { path: '/login', element: <LoginPage /> },
  { path: '*', element: <NotFoundPage /> },
]);
EOF

cat > src/main.tsx <<'EOF'
import React from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { router } from './router';
import { queryClient } from './lib/query-client';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton />
    </QueryClientProvider>
  </React.StrictMode>,
);
EOF

# Eliminar App.tsx antiguo (ya no se usa)
if [ -f src/App.tsx ]; then
  rm src/App.tsx
  echo "  → src/App.tsx eliminado (sustituido por router.tsx)"
fi

echo "[12/12] Ajustando src/index.css para títulos de página"
# Añadimos utilidad line-clamp si no existe (tailwind 3.3+ la trae por defecto)
if ! grep -q "line-clamp" src/index.css; then
  cat >> src/index.css <<'EOF'

@layer utilities {
  .line-clamp-2 {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}
EOF
fi

echo
echo "================================================================"
echo "  LISTO"
echo "================================================================"
cat <<'EOF'

Arranca el frontend:

  npm run dev

Y abre http://localhost:5173

Deberías poder:
  1) Ver Home con stats en vivo (diccionarios, entradas, acepciones).
  2) Navegar a "Diccionarios" (público).
  3) Entrar a un diccionario y ver el listado paginado con filtro.
  4) Click en una entrada → detalle con chips semánticos.
  5) Buscar desde el header o desde /search (fuzzy).
  6) Login con admin@ill.cu / admin123 → header muestra usuario + logout.
  7) Sidebar cambia según rol (admin ve "Administración", editor ve "Mis diccionarios").

Rutas activas:
  /                      Home público
  /sources               Lista de diccionarios
  /sources/:id           Detalle + listado paginado
  /entries/:id           Detalle de entrada
  /search?q=             Búsqueda fuzzy
  /login                 Login
  /my-dictionaries       (protegida) mis diccionarios
  *                      404

Notas:
  • Los botones "Editar" en source/entry todavía no navegan a un editor
    (eso es F2 del frontend). Actualmente apuntan a /sources/:id/edit y
    /entries/:id/edit, que aún no existen → 404 si se pulsan.
  • Falta /admin (panel de importar/asignar/usuarios). Lo haremos en F2
    junto con los formularios de escritura.
  • La sesión persiste en localStorage. Si el backend invalida el token
    (ej. tras desactivar al usuario), el primer request devuelve 401 y se
    limpia la sesión automáticamente.

Siguiente turno:
  • Página /admin (importar XML, gestión de usuarios, asignaciones).
  • Página /entries/:id/edit con formulario completo (crear/editar sentidos,
    headwords, xrefs).
  • Página /sources/:id/edit (metadatos) + botón Export XML.

EOF