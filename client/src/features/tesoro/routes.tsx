import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router-dom';
import { ProjectAdminRoute, ProtectedRoute } from '@/components/route-guards';
import { LegacyRedirect } from '@/components/legacy-redirect';

function lazyPage<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return { lazy: async () => ({ Component: (await load())[name] }) };
}

export const tesoroRoute: RouteObject = {
  path: 'tesoro',
  lazy: async () => ({
    Component: (await import('./tesoro-layout')).TesoroLayout,
  }),
  children: [
    { index: true, ...lazyPage(() => import('@/pages/volumes'), 'VolumesPage') },
    { path: 'volumes/:slug', ...lazyPage(() => import('@/pages/volume-detail'), 'VolumeDetailPage') },
    { path: 'sources', ...lazyPage(() => import('@/pages/sources'), 'SourcesPage') },
    { path: 'sources/:id', ...lazyPage(() => import('@/pages/source-detail'), 'SourceDetailPage') },
    { path: 'sources/:id/lemas/:lemaId', ...lazyPage(() => import('@/pages/vol1-lema-editor'), 'Vol1LemaEditorPage') },
    { path: 'entries/:id', ...lazyPage(() => import('@/pages/entry-detail'), 'EntryDetailPage') },
    { path: 'search', ...lazyPage(() => import('@/pages/search'), 'SearchPage') },

    {
      element: <ProtectedRoute />,
      children: [
        { path: 'sources/:id/edit', ...lazyPage(() => import('@/pages/source-edit'), 'SourceEditPage') },
        { path: 'sources/:id/entries/new', ...lazyPage(() => import('@/pages/new-entry'), 'NewEntryPage') },
        { path: 'entries/:id/edit', ...lazyPage(() => import('@/pages/entry-edit'), 'EntryEditPage') },
        {
          path: 'my-dictionaries',
          lazy: async () => {
            const { SourcesPage } = await import('@/pages/sources');
            return { Component: () => <SourcesPage mine /> };
          },
        },
      ],
    },

    {
      element: <ProjectAdminRoute project="tesoro-digecu" />,
      children: [
        { path: 'admin', ...lazyPage(() => import('@/pages/admin'), 'TesoroAdminPage') },
      ],
    },
  ],
};

const legacy: Array<[from: string, to: string]> = [
  ['sources', '/tesoro/sources'],
  ['sources/:id', '/tesoro/sources/:id'],
  ['sources/:id/edit', '/tesoro/sources/:id/edit'],
  ['sources/:id/entries/new', '/tesoro/sources/:id/entries/new'],
  ['entries/:id', '/tesoro/entries/:id'],
  ['entries/:id/edit', '/tesoro/entries/:id/edit'],
  ['search', '/tesoro/search'],
  ['my-dictionaries', '/tesoro/my-dictionaries'],
];

export const tesoroLegacyRedirects: RouteObject[] = legacy.map(([from, to]) => ({
  path: from,
  element: <LegacyRedirect to={to} />,
}));
