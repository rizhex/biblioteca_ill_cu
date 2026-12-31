import { NavLink } from 'react-router-dom';
import { Home, Layers, Map, Settings, Users } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { cn } from '@/lib/utils';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition',
    isActive
      ? 'bg-primary/10 text-primary'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
  );

export function AtlasSidebar() {
  const user = useAuthStore((s) => s.user);
  const canAdmin =
    user?.role === 'super_admin' ||
    (user?.role === 'admin' && user?.project === 'atlas');

  return (
    <aside className="w-56 shrink-0 border-r border-border p-3">
      <nav className="space-y-1">
        <NavLink to="/atlas" end className={linkClass}>
          <Home size={15} /> Inicio
        </NavLink>
        {canAdmin && (
          <NavLink to="/atlas/informantes" className={linkClass}>
            <Users size={15} /> Informantes
          </NavLink>
        )}
        <NavLink to="/atlas/mapa" className={linkClass}>
          <Map size={15} /> Mapa
        </NavLink>
        <NavLink to="/atlas/mapas-linguisticos" className={linkClass}>
          <Layers size={15} /> Mapas lingüísticos
        </NavLink>
        {canAdmin && (
          <NavLink to="/atlas/admin" className={linkClass}>
            <Settings size={15} /> Admin
          </NavLink>
        )}
      </nav>
    </aside>
  );
}
