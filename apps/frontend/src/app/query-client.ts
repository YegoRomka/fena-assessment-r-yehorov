import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '#common/api/api-error.ts';
import { FIRST_SERVER_ERROR_STATUS } from '#common/api/api.constants.ts';

const MAX_QUERY_RETRIES = 2;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status < FIRST_SERVER_ERROR_STATUS) && failureCount < MAX_QUERY_RETRIES,
      refetchOnWindowFocus: false,
    },
  },
});
