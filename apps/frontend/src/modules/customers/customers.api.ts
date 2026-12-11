import { httpClient } from '#common/api/http-client.ts';
import { requireData } from '#common/api/require-data.ts';
import { toCustomerHeader } from '#common/api/to-customer-header.ts';

export const customersQueryKeys = {
  all: ['customers'] as const,
  current: (email: string) => [...customersQueryKeys.all, 'current', email] as const,
  devList: () => [...customersQueryKeys.all, 'dev-list'] as const,
};

export async function getCurrentCustomer(email: string) {
  return requireData(await httpClient.GET('/api/customers/me', { params: { header: toCustomerHeader(email) } }));
}

export async function getDevCustomerList() {
  return requireData(await httpClient.GET('/api/dev/customers'));
}
