import { useQuery } from '@tanstack/react-query';

import { httpClient } from '#common/api/http-client.ts';

type ApiStatusKey = 'apiStatus.checking' | 'apiStatus.available' | 'apiStatus.unavailable';

function toApiStatusKey(isPending: boolean, isSuccess: boolean): ApiStatusKey {
  if (isPending) {
    return 'apiStatus.checking';
  }

  return isSuccess ? 'apiStatus.available' : 'apiStatus.unavailable';
}

export function useCataloguePage() {
  const health = useQuery({
    queryKey: ['health'],
    queryFn: async () => (await httpClient.GET('/api/health')).data,
  });

  return { apiStatusKey: toApiStatusKey(health.isPending, health.isSuccess) };
}
