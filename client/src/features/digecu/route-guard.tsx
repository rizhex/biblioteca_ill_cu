import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { getDigecuVisibility } from './api';

export function DigecuRoute({ children }: { children?: ReactNode }) {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  const [isPublic, setIsPublic] = useState<boolean | null>(null);

  useEffect(() => {
    if (token) return;
    let cancelled = false;
    getDigecuVisibility()
      .then((r) => { if (!cancelled) setIsPublic(r.isPublic); })
      .catch(() => { if (!cancelled) setIsPublic(false); });
    return () => { cancelled = true; };
  }, [token]);

  if (token) return <>{children ?? <Outlet />}</>;
  if (isPublic === null) {
    return <div className="px-6 py-8 text-muted-foreground">Cargando…</div>;
  }
  if (isPublic) return <>{children ?? <Outlet />}</>;
  return <Navigate to="/login" replace state={{ from: location.pathname }} />;
}
