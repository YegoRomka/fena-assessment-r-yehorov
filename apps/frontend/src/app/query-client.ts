import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '#common/api/api-error.ts';

const MAX_QUERY_RETRIES = 2;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status < 500) && failureCount < MAX_QUERY_RETRIES,
      refetchOnWindowFocus: false,
    },
  },
});
