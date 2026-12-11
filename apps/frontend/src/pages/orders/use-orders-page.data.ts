import { skipToken, useQuery } from '@tanstack/react-query';

import { getOrderList, ordersQueryKeys } from '#modules/orders/orders.api.ts';

export function useOrderListData(email: string | null) {
  return useQuery({
    queryKey: ordersQueryKeys.list(email ?? ''),
    queryFn: email ? () => getOrderList(email) : skipToken,
  });
}
