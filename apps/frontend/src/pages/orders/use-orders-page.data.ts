import { skipToken, useQuery } from '@tanstack/react-query';

import { getOrderList, getOrderStatusCounts, ordersQueryKeys } from '#modules/orders/orders.api.ts';

export function useOrderListData(email: string | null) {
  return useQuery({
    queryKey: ordersQueryKeys.list(email ?? ''),
    queryFn: email ? () => getOrderList(email) : skipToken,
  });
}

export function useOrderStatusCountsData(email: string | null) {
  return useQuery({
    queryKey: ordersQueryKeys.statusCounts(email ?? ''),
    queryFn: email ? () => getOrderStatusCounts(email) : skipToken,
  });
}
