import { createBrowserRouter } from 'react-router-dom';
import { AppLayout } from '@/components/layout/app-layout';
import { AdminRoute, ProtectedRoute } from '@/components/route-guards';
import { HomePage } from '@/pages/home';
import { LoginPage } from '@/pages/login';
import { SourcesPage } from '@/pages/sources';
import { SourceDetailPage } from '@/pages/source-detail';
import { SourceEditPage } from '@/pages/source-edit';
import { EntryDetailPage } from '@/pages/entry-detail';
import { EntryEditPage } from '@/pages/entry-edit';
import { NewEntryPage } from '@/pages/new-entry';
import { SearchPage } from '@/pages/search';
import { NotFoundPage } from '@/pages/not-found';
import { AccountPage } from '@/pages/account';
import { AdminPage } from '@/pages/admin';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'sources', element: <SourcesPage /> },
      { path: 'sources/:id', element: <SourceDetailPage /> },
      {
        path: 'sources/:id/edit',
        element: <ProtectedRoute><SourceEditPage /></ProtectedRoute>,
      },
      {
        path: 'sources/:id/entries/new',
        element: <ProtectedRoute><NewEntryPage /></ProtectedRoute>,
      },
      { path: 'entries/:id', element: <EntryDetailPage /> },
      {
        path: 'entries/:id/edit',
        element: <ProtectedRoute><EntryEditPage /></ProtectedRoute>,
      },
      { path: 'search', element: <SearchPage /> },
      {
        path: 'my-dictionaries',
        element: <ProtectedRoute><SourcesPage mine /></ProtectedRoute>,
      },
      { path: 'account', element: <ProtectedRoute><AccountPage /></ProtectedRoute> },
      {
        path: 'admin',
        element: <AdminRoute><AdminPage /></AdminRoute>,
      },
    ],
  },
  { path: '/login', element: <LoginPage /> },
  { path: '*', element: <NotFoundPage /> },
]);
