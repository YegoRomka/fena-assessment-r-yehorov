import { CUSTOMER_EMAIL_HEADER } from '@orders/shared';

import { httpClient } from '#common/api/http-client.ts';
import { requireData } from '#common/api/require-data.ts';

export const couponsQueryKeys = {
  all: ['coupons'] as const,
  availableList: (email: string) => [...couponsQueryKeys.all, 'available', email] as const,
};

export async function getAvailableCouponList(email: string) {
  return requireData(await httpClient.GET('/api/coupons', { params: { header: { [CUSTOMER_EMAIL_HEADER]: email } } }));
}
