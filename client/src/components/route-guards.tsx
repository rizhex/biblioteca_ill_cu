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
