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
