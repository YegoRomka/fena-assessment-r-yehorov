import { skipToken, useQuery } from '@tanstack/react-query';

import { customersQueryKeys, getCurrentCustomer } from '#modules/customers/customers.api.ts';
import { getUnpaidOrderCount, ordersQueryKeys } from '#modules/orders/orders.api.ts';

import { toUnpaidCountPollInterval } from './helpers/to-unpaid-count-poll-interval.ts';

export function useCurrentCustomerData(email: string | null) {
  return useQuery({
    queryKey: customersQueryKeys.current(email ?? ''),
    queryFn: email ? () => getCurrentCustomer(email) : skipToken,
  });
}

export function useUnpaidOrderCountData(email: string | null) {
  return useQuery({
    queryKey: ordersQueryKeys.unpaidCount(email ?? ''),
    queryFn: email ? () => getUnpaidOrderCount(email) : skipToken,
    select: (data) => data.count,
    refetchInterval: (query) => toUnpaidCountPollInterval(query.state.data?.count),
  });
}
