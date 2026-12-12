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
