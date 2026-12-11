import { toErrorCode } from '#common/api/to-error-code.ts';
import { useNow } from '#common/hooks/use-now.ts';
import { useBasketItemCount } from '#modules/basket/basket.store.ts';
import { useCustomerSessionStore } from '#modules/customers/customers.store.ts';

import { toOrderCardView } from './helpers/to-order-card-view.ts';
import { toOrdersPageStatus } from './helpers/to-orders-page-status.ts';
import { EXPIRY_TICK_MS, SKELETON_COUNT } from './orders.constants.ts';
import type { OrdersErrorState } from './orders.types.ts';
import { useOrderListData } from './use-orders-page.data.ts';

export function useOrdersPage() {
  const email = useCustomerSessionStore((state) => state.email);
  const orders = useOrderListData(email);
  const basketItemCount = useBasketItemCount();
  const hasNewOrders = orders.data?.some((order) => order.expiresAt !== null) ?? false;
  const now = useNow(EXPIRY_TICK_MS, hasNewOrders);

  const handleRetry = () => {
    void orders.refetch();
  };

  const error: OrdersErrorState = { errorCode: toErrorCode(orders.error), onRetry: handleRetry };

  return {
    status: toOrdersPageStatus(orders.isPending, orders.isError, orders.data?.length ?? 0),
    orders: (orders.data ?? []).map((order) => toOrderCardView(order, now)),
    skeletonCount: SKELETON_COUNT,
    basketItemCount,
    error,
  };
}
