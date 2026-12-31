import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router-dom';
import { ProjectAdminRoute } from '@/components/route-guards';
import { DigecuRoute } from './route-guard';

function lazyPage<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return { lazy: async () => ({ Component: (await load())[name] }) };
}

export const digecuRoute: RouteObject = {
  path: 'digecu',
  lazy: async () => ({
    Component: (await import('./digecu-layout')).DigecuLayout,
  }),
  children: [
    {
      element: <DigecuRoute />,
      children: [
        { index: true, ...lazyPage(() => import('@/pages/digecu'), 'DigecuSearchPage') },
        { path: 'inicio', ...lazyPage(() => import('@/pages/digecu/inicio'), 'DigecuHomePage') },
        { path: ':id', ...lazyPage(() => import('@/pages/digecu-lema'), 'DigecuLemaPage') },
        { path: 'new', ...lazyPage(() => import('@/pages/digecu-lema'), 'DigecuLemaPage') },
        {
          element: <ProjectAdminRoute project="tesoro-digecu" />,
          children: [
            { path: 'admin', ...lazyPage(() => import('@/pages/admin'), 'DigecuAdminPage') },
          ],
        },
      ],
    },
  ],
};
