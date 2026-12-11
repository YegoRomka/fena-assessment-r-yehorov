import { createBrowserRouter } from 'react-router';

import { PATHS } from '#common/routing/paths.ts';

import { AppLayout } from './layout/app-layout.tsx';
import { CustomerRoute } from './routing/customer-route/customer-route.tsx';

export const router = createBrowserRouter([
  {
    Component: AppLayout,
    children: [
      {
        path: PATHS.shop,
        lazy: async () => ({ Component: (await import('#pages/catalogue/catalogue-page.tsx')).CataloguePage }),
      },
      {
        path: PATHS.product,
        lazy: async () => ({ Component: (await import('#pages/product/product-page.tsx')).ProductPage }),
      },
      {
        path: PATHS.login,
        lazy: async () => ({ Component: (await import('#pages/login/login-page.tsx')).LoginPage }),
      },
      {
        Component: CustomerRoute,
        children: [
          {
            path: PATHS.basket,
            lazy: async () => ({ Component: (await import('#pages/basket/basket-page.tsx')).BasketPage }),
          },
          {
            path: PATHS.orders,
            lazy: async () => ({ Component: (await import('#pages/orders/orders-page.tsx')).OrdersPage }),
          },
          {
            path: PATHS.order,
            lazy: async () => ({ Component: (await import('#pages/order/order-page.tsx')).OrderPage }),
          },
        ],
      },
      {
        path: '*',
        lazy: async () => ({ Component: (await import('#pages/not-found/not-found-page.tsx')).NotFoundPage }),
      },
    ],
  },
]);
