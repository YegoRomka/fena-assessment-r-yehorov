import { createBrowserRouter } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';

import { AppLayout } from './layout/app-layout.tsx';

export const router = createBrowserRouter([
  {
    Component: AppLayout,
    children: [
      {
        path: PATHS.shop,
        lazy: async () => ({ Component: (await import('#pages/catalogue/catalogue-page.tsx')).CataloguePage }),
      },
      {
        path: '*',
        lazy: async () => ({ Component: (await import('#pages/not-found/not-found-page.tsx')).NotFoundPage }),
      },
    ],
  },
]);
