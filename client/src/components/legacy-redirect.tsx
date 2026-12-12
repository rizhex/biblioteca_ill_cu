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
