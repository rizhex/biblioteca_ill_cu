import { createBrowserRouter } from 'react-router-dom';
import { LibraryLayout } from '@/components/layout/library-layout';
import { LibrarySidebarLayout } from '@/components/layout/library-sidebar-layout';
import { AdminRoute, ProtectedRoute } from '@/components/route-guards';
import { LibraryHomePage } from '@/pages/library-home';
import { LoginPage } from '@/pages/login';
import { AccountPage } from '@/pages/account';
import { NotFoundPage } from '@/pages/not-found';
import { tesoroLegacyRedirects, tesoroRoute } from '@/features/tesoro/routes';
import { digecuRoute } from '@/features/digecu/routes';
import { atlasRoute } from '@/features/atlas/routes';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <LibraryLayout />,
    children: [
      {
        element: <LibrarySidebarLayout />,
        children: [
          { index: true, element: <LibraryHomePage /> },
          { path: 'account', element: <ProtectedRoute><AccountPage /></ProtectedRoute> },
          {
            element: <AdminRoute />,
            children: [
              {
                path: 'admin',
                lazy: async () => {
                  const m = await import('@/pages/admin');
                  return { Component: m.LibraryAdminPage };
                },
              },
            ],
          },
        ],
      },
      digecuRoute,
      atlasRoute,
      tesoroRoute,
      ...tesoroLegacyRedirects,
    ],
  },
  { path: '/login', element: <LoginPage /> },
  { path: '*', element: <NotFoundPage /> },
]);
