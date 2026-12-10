import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';

import { queryClient } from './query-client.ts';
import { router } from './router.ts';
import { useApp } from './use-app.ts';

export function App() {
  useApp();

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
