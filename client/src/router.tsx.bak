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
