import { CUSTOMER_EMAIL_HEADER } from '@orders/shared';

import type { CreateOrderBody, PreviewOrderBody } from '#common/api/api-types.ts';
import { httpClient } from '#common/api/http-client.ts';
import { requireData } from '#common/api/require-data.ts';

export const ordersQueryKeys = {
  all: ['orders'] as const,
  lists: () => [...ordersQueryKeys.all, 'list'] as const,
  previews: () => [...ordersQueryKeys.all, 'preview'] as const,
  preview: (email: string, body: PreviewOrderBody) => [...ordersQueryKeys.previews(), email, body] as const,
};

export async function previewOrder(email: string, body: PreviewOrderBody) {
  return requireData(
    await httpClient.POST('/api/orders/preview', {
      params: { header: { [CUSTOMER_EMAIL_HEADER]: email } },
      body,
    }),
  );
}

export async function createOrder(email: string, body: CreateOrderBody) {
  return requireData(
    await httpClient.POST('/api/orders/create', {
      params: { header: { [CUSTOMER_EMAIL_HEADER]: email } },
      body,
    }),
  );
}
