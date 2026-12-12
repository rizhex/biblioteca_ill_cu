#!/usr/bin/env bash
set -euo pipefail

# ---------- comprobaciones ----------
[ -f src/router.tsx ] || { echo "Ejecuta esto desde la carpeta client/"; exit 1; }

if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  if [ -n "$(git status --porcelain -- .)" ] && [ "${FORCE:-0}" != "1" ]; then
    echo "Hay cambios sin commitear en client/. Haz commit primero (o ejecuta con FORCE=1)."
    exit 1
  fi
fi

echo "==> 1/4 Reescribiendo enlaces hardcodeados a /tesoro/*"
mapfile -t files < <(find src/pages -name '*.tsx'; echo src/features/lexicon/hooks.ts)
perl -pi -e 's#(["\x27`])/(sources|entries|search|admin|my-dictionaries)(?=[/"\x27`?])#$1/tesoro/$2#g' "${files[@]}"

echo "==> 2/4 Creando archivos nuevos"
mkdir -p src/features/library src/features/tesoro

# ---------- registro de secciones ----------
cat > src/features/library/sections.ts <<'EOF'
import { LibraryBig } from 'lucide-react';

export interface LibrarySection {
  id: string;
  name: string;
  description: string;
  /** Ruta base de la sección dentro de la SPA. */
  to: string;
  icon: typeof LibraryBig;
  /** Si es false se muestra como "Próximamente" y no es navegable. */
  enabled: boolean;
}

/**
 * Para añadir una sección nueva (p. ej. literatura):
 *  1. Añadir una entrada aquí.
 *  2. Crear src/features/<seccion>/ con su layout y routes.tsx.
 *  3. Registrar su ruta en src/router.tsx.
 */
export const sections: LibrarySection[] = [
  {
    id: 'tesoro',
    name: 'Tesoro Lexicográfico',
    description:
      'Diccionarios del español de Cuba: consulta, búsqueda tolerante a erratas, edición y exportación.',
    to: '/tesoro',
    icon: LibraryBig,
    enabled: true,
  },
];
EOF

# ---------- redirects de rutas antiguas ----------
cat > src/components/legacy-redirect.tsx <<'EOF'
import { Navigate, generatePath, useLocation, useParams } from 'react-router-dom';

/**
 * Redirige una ruta antigua a la nueva conservando params, query y hash.
 * Ej: <LegacyRedirect to="/tesoro/sources/:id" />
 */
export function LegacyRedirect({ to }: { to: string }) {
  const params = useParams();
  const { search, hash } = useLocation();
  const pathname = generatePath(to, params as Record<string, string>);
  return <Navigate to={{ pathname, search, hash }} replace />;
}
EOF

# ---------- guards (ahora admiten uso como layout route con <Outlet />) ----------
cat > src/components/route-guards.tsx <<'EOF'
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuthStore } from '@/stores/auth.store';

/** Requiere sesión. Úsalo envolviendo un elemento o como layout route (sin children). */
export function ProtectedRoute({ children }: { children?: ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <>{children ?? <Outlet />}</>;
}

/** Requiere rol admin. Úsalo envolviendo un elemento o como layout route (sin children). */
export function AdminRoute({ children }: { children?: ReactNode }) {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'admin') return <Navigate to="/" replace />;
  return <>{children ?? <Outlet />}</>;
}
EOF

# ---------- layouts globales ----------
cat > src/components/layout/header.tsx <<'EOF'
import { Link, NavLink } from 'react-router-dom';
import { BookOpen, LogOut, User as UserIcon } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { useLogout } from '@/features/auth/hooks';
import { sections } from '@/features/library/sections';
import { cn } from '@/lib/utils';

export function Header() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const enabled = sections.filter((s) => s.enabled);

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/85 backdrop-blur">
      <div className="flex h-16 items-center gap-4 px-6">
        <Link to="/" className="flex items-center gap-2.5 transition-opacity hover:opacity-80">
          <div className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <BookOpen size={18} />
          </div>
          <div className="hidden sm:block">
            <div className="text-base font-semibold tracking-tight">Biblioteca Virtual</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
              ILL
            </div>
          </div>
        </Link>

        <nav className="ml-4 flex items-center gap-1">
          {enabled.map((s) => (
            <NavLink
              key={s.id}
              to={s.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-foreground/70 hover:bg-muted hover:text-foreground',
                )
              }
            >
              <s.icon size={15} />
              <span className="hidden md:inline">{s.name}</span>
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <Link
                to="/account"
                className="hidden md:flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm transition hover:bg-muted"
                title="Mi cuenta"
              >
                <UserIcon size={14} className="text-muted-foreground" />
                <span className="font-medium">{user.email}</span>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                  {user.role}
                </span>
              </Link>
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

cat > src/components/layout/library-layout.tsx <<'EOF'
import { Outlet } from 'react-router-dom';
import { Header } from './header';

/** Nivel 1: header global de la biblioteca + lo que renderice cada sección. */
export function LibraryLayout() {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <Outlet />
    </div>
  );
}
EOF

cat > src/components/layout/page-shell.tsx <<'EOF'
import { Outlet } from 'react-router-dom';

/** Contenedor centrado para páginas sin sidebar (portada, cuenta…). */
export function PageShell() {
  return (
    <main className="px-6 py-8">
      <div className="mx-auto max-w-6xl">
        <Outlet />
      </div>
    </main>
  );
}
EOF

# ---------- portada de la biblioteca ----------
cat > src/pages/library-home.tsx <<'EOF'
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { sections } from '@/features/library/sections';

export function LibraryHomePage() {
  return (
    <div className="space-y-10 animate-fade-in">
      <section className="space-y-3 pt-4">
        <h1 className="font-serif text-4xl font-semibold tracking-tight md:text-5xl">
          Biblioteca Virtual
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
          Elige una sección para comenzar.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((s) =>
          s.enabled ? (
            <Link
              key={s.id}
              to={s.to}
              className="group flex flex-col rounded-xl border border-border bg-card p-6 transition hover:border-primary/40 hover:shadow-md"
            >
              <div className="mb-4 grid size-11 place-items-center rounded-lg bg-primary/10 text-primary">
                <s.icon size={22} />
              </div>
              <div className="font-serif text-xl font-semibold group-hover:text-primary">
                {s.name}
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {s.description}
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                Entrar
                <ArrowRight size={14} />
              </div>
            </Link>
          ) : (
            <div
              key={s.id}
              className="flex flex-col rounded-xl border border-dashed border-border bg-muted/30 p-6 opacity-70"
            >
              <div className="mb-4 grid size-11 place-items-center rounded-lg bg-muted text-muted-foreground">
                <s.icon size={22} />
              </div>
              <div className="font-serif text-xl font-semibold">{s.name}</div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                {s.description}
              </p>
              <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Próximamente
              </div>
            </div>
          ),
        )}
      </section>
    </div>
  );
}
EOF

# ---------- sección Tesoro ----------
cat > src/features/tesoro/tesoro-sidebar.tsx <<'EOF'
import { Link, NavLink } from 'react-router-dom';
import { BookMarked, Home, LibraryBig, ShieldCheck, ArrowLeft } from 'lucide-react';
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
  { to: '/tesoro', label: 'Inicio', icon: Home, end: true },
  { to: '/tesoro/sources', label: 'Diccionarios', icon: LibraryBig },
  { to: '/tesoro/my-dictionaries', label: 'Mis diccionarios', icon: BookMarked, roles: ['editor', 'admin'] },
  { to: '/tesoro/admin', label: 'Administración', icon: ShieldCheck, roles: ['admin'] },
];

export function TesoroSidebar() {
  const user = useAuthStore((s) => s.user);
  const visible = items.filter((it) => !it.roles || (user && it.roles.includes(user.role)));

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-border bg-muted/40 p-4">
      <Link
        to="/"
        className="mb-4 flex items-center gap-2 px-2 text-xs text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft size={12} />
        Biblioteca
      </Link>
      <div className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Tesoro Lexicográfico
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

cat > src/features/tesoro/tesoro-search-bar.tsx <<'EOF'
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon } from 'lucide-react';

export function TesoroSearchBar() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    if (!term) return;
    navigate(`/tesoro/search?q=${encodeURIComponent(term)}`);
  }

  return (
    <form onSubmit={onSearch} className="max-w-xl">
      <div className="relative">
        <SearchIcon
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
        />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar lema en el Tesoro (admite erratas)…"
          className="h-9 w-full rounded-md border border-border bg-muted/50 pl-9 pr-3 text-sm outline-none transition focus:border-ring focus:bg-card focus:ring-2 focus:ring-ring/20"
        />
      </div>
    </form>
  );
}
EOF

cat > src/features/tesoro/tesoro-layout.tsx <<'EOF'
import { Outlet } from 'react-router-dom';
import { TesoroSidebar } from './tesoro-sidebar';
import { TesoroSearchBar } from './tesoro-search-bar';

/** Nivel 2: layout propio de la sección Tesoro (sidebar + búsqueda). */
export function TesoroLayout() {
  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <TesoroSidebar />
      <main className="flex-1 min-w-0 px-6 py-8">
        <div className="mx-auto max-w-6xl space-y-8">
          <TesoroSearchBar />
          <Outlet />
        </div>
      </main>
    </div>
  );
}
EOF

cat > src/features/tesoro/routes.tsx <<'EOF'
import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router-dom';
import { AdminRoute, ProtectedRoute } from '@/components/route-guards';
import { LegacyRedirect } from '@/components/legacy-redirect';

/** Carga una página con code-splitting: el Tesoro no pesa hasta que se entra a él. */
function lazyPage<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return { lazy: async () => ({ Component: (await load())[name] }) };
}

export const tesoroRoute: RouteObject = {
  path: 'tesoro',
  lazy: async () => ({
    Component: (await import('./tesoro-layout')).TesoroLayout,
  }),
  children: [
    // ---- públicas ----
    { index: true, ...lazyPage(() => import('@/pages/home'), 'HomePage') },
    { path: 'sources', ...lazyPage(() => import('@/pages/sources'), 'SourcesPage') },
    { path: 'sources/:id', ...lazyPage(() => import('@/pages/source-detail'), 'SourceDetailPage') },
    { path: 'entries/:id', ...lazyPage(() => import('@/pages/entry-detail'), 'EntryDetailPage') },
    { path: 'search', ...lazyPage(() => import('@/pages/search'), 'SearchPage') },

    // ---- requieren sesión ----
    {
      element: <ProtectedRoute />,
      children: [
        { path: 'sources/:id/edit', ...lazyPage(() => import('@/pages/source-edit'), 'SourceEditPage') },
        { path: 'sources/:id/entries/new', ...lazyPage(() => import('@/pages/new-entry'), 'NewEntryPage') },
        { path: 'entries/:id/edit', ...lazyPage(() => import('@/pages/entry-edit'), 'EntryEditPage') },
        {
          path: 'my-dictionaries',
          lazy: async () => {
            const { SourcesPage } = await import('@/pages/sources');
            return { Component: () => <SourcesPage mine /> };
          },
        },
      ],
    },

    // ---- requieren rol admin ----
    {
      element: <AdminRoute />,
      children: [{ path: 'admin', ...lazyPage(() => import('@/pages/admin'), 'AdminPage') }],
    },
  ],
};

/** Rutas anteriores a la biblioteca → nuevas rutas bajo /tesoro. */
const legacy: Array<[from: string, to: string]> = [
  ['sources', '/tesoro/sources'],
  ['sources/:id', '/tesoro/sources/:id'],
  ['sources/:id/edit', '/tesoro/sources/:id/edit'],
  ['sources/:id/entries/new', '/tesoro/sources/:id/entries/new'],
  ['entries/:id', '/tesoro/entries/:id'],
  ['entries/:id/edit', '/tesoro/entries/:id/edit'],
  ['search', '/tesoro/search'],
  ['my-dictionaries', '/tesoro/my-dictionaries'],
  ['admin', '/tesoro/admin'],
];

export const tesoroLegacyRedirects: RouteObject[] = legacy.map(([from, to]) => ({
  path: from,
  element: <LegacyRedirect to={to} />,
}));
EOF

# ---------- router ----------
cat > src/router.tsx <<'EOF'
import { createBrowserRouter } from 'react-router-dom';
import { LibraryLayout } from '@/components/layout/library-layout';
import { PageShell } from '@/components/layout/page-shell';
import { ProtectedRoute } from '@/components/route-guards';
import { LibraryHomePage } from '@/pages/library-home';
import { LoginPage } from '@/pages/login';
import { AccountPage } from '@/pages/account';
import { NotFoundPage } from '@/pages/not-found';
import { tesoroLegacyRedirects, tesoroRoute } from '@/features/tesoro/routes';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <LibraryLayout />,
    children: [
      {
        element: <PageShell />,
        children: [
          { index: true, element: <LibraryHomePage /> },
          { path: 'account', element: <ProtectedRoute><AccountPage /></ProtectedRoute> },
        ],
      },

      // Secciones de la biblioteca (cada una con su layout y rutas)
      tesoroRoute,

      // Compatibilidad con enlaces antiguos
      ...tesoroLegacyRedirects,
    ],
  },
  { path: '/login', element: <LoginPage /> },
  { path: '*', element: <NotFoundPage /> },
]);
EOF

echo "==> 3/4 Eliminando layout y sidebar antiguos"
rm -f src/components/layout/app-layout.tsx src/components/layout/sidebar.tsx

echo "==> 4/4 Verificación"
echo "--- Enlaces antiguos que hayan quedado (debería estar vacío) ---"
grep -rnE "[\"'\`]/(sources|entries|search|admin|my-dictionaries)" src || echo "(ninguno)"
echo
echo "--- Comprobación de tipos ---"
npx tsc -b 2>&1 | tail -30 || true
echo
echo "Listo. Revisa los cambios con: git diff --stat   y prueba con: npm run dev"