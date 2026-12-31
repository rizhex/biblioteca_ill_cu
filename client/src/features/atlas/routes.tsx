import type { ComponentType } from 'react';
import type { RouteObject } from 'react-router-dom';
import { ProjectAdminRoute } from '@/components/route-guards';
import { AtlasRoute } from './route-guard';

function lazyPage<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return { lazy: async () => ({ Component: (await load())[name] }) };
}

export const atlasRoute: RouteObject = {
  path: 'atlas',
  lazy: async () => ({
    Component: (await import('./atlas-layout')).AtlasLayout,
  }),
  children: [
    {
      element: <AtlasRoute />,
      children: [
        { index: true, ...lazyPage(() => import('@/pages/atlas'), 'AtlasHomePage') },
        {
          path: 'mapas-linguisticos',
          ...lazyPage(() => import('@/pages/atlas/mapas-linguisticos'), 'AtlasMapasLinguisticosPage'),
        },
        {
          path: 'mapa',
          ...lazyPage(() => import('@/pages/atlas/mapa'), 'AtlasMapaPage'),
        },
        {
          path: 'paginas/:codigo',
          ...lazyPage(() => import('@/pages/atlas/pagina'), 'AtlasPaginaPage'),
        },
        {
          element: <ProjectAdminRoute project="atlas" />,
          children: [
            { path: 'informantes', ...lazyPage(() => import('@/pages/atlas/informantes'), 'AtlasSearchPage') },
            {
              path: 'informantes/:id',
              ...lazyPage(() => import('@/pages/atlas/informante-detail'), 'AtlasInformanteDetailPage'),
            },
            {
              path: 'preguntas/:id/respuestas',
              ...lazyPage(() => import('@/pages/atlas/respuestas-by-pregunta'), 'AtlasRespuestasByPreguntaPage'),
            },
            {
              path: 'admin',
              ...lazyPage(() => import('@/pages/atlas/admin'), 'AtlasAdminPage'),
            },
          ],
        },
      ],
    },
  ],
};
