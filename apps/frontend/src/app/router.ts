import { createBrowserRouter } from 'react-router';

export const router = createBrowserRouter([
  {
    path: '/',
    lazy: async () => ({ Component: (await import('#pages/catalogue/catalogue-page.tsx')).CataloguePage }),
  },
  {
    path: '*',
    lazy: async () => ({ Component: (await import('#pages/not-found/not-found-page.tsx')).NotFoundPage }),
  },
]);
