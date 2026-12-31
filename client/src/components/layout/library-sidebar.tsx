import { NavLink } from 'react-router-dom';
import { Home, ShieldCheck, User as UserIcon } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { sections } from '@/features/library/sections';
import { cn } from '@/lib/utils';

export function LibrarySidebar() {
  const user = useAuthStore((s) => s.user);
  const enabled = sections.filter((s) => s.enabled);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition',
      isActive
        ? 'bg-primary/10 text-primary'
        : 'text-foreground/70 hover:bg-muted hover:text-foreground',
    );

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-border bg-muted/40 p-4">
      <div className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Secciones
      </div>
      <nav className="space-y-1">
        <NavLink to="/" end className={linkClass}>
          <Home size={16} /> Inicio
        </NavLink>
        {enabled.map((s) => (
          <NavLink key={s.id} to={s.to} className={linkClass}>
            <s.icon size={16} /> {s.name}
          </NavLink>
        ))}
      </nav>

      {(user?.role === 'admin' || user?.role === 'super_admin') && (
        <>
          <div className="mt-6 mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Administración
          </div>
          <nav className="space-y-1">
            <NavLink to="/admin" className={linkClass}>
              <ShieldCheck size={16} /> Panel admin
            </NavLink>
          </nav>
        </>
      )}

      {user && (
        <>
          <div className="mt-6 mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Cuenta
          </div>
          <nav className="space-y-1">
            <NavLink to="/account" className={linkClass}>
              <UserIcon size={16} /> Mi cuenta
            </NavLink>
          </nav>
        </>
      )}
    </aside>
  );
}
