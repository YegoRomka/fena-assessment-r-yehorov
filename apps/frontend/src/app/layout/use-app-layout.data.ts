import { skipToken, useQuery } from '@tanstack/react-query';

import { customersQueryKeys, getCurrentCustomer } from '#modules/customers/customers.api.ts';

export function useCurrentCustomerData(email: string | null) {
  return useQuery({
    queryKey: customersQueryKeys.current(email ?? ''),
    queryFn: email ? () => getCurrentCustomer(email) : skipToken,
  });
}
