import { toErrorCode } from '#common/api/to-error-code.ts';
import { useNow } from '#common/hooks/use-now.ts';
import { useBasketItemCount } from '#modules/basket/basket.store.ts';
import { useCustomerSessionStore } from '#modules/customers/customers.store.ts';

import { toOrderCardView } from './helpers/to-order-card-view.ts';
import { toOrderGroups } from './helpers/to-order-groups.ts';
import { toOrderStatusStats } from './helpers/to-order-status-stats.ts';
import { toOrdersPageStatus } from './helpers/to-orders-page-status.ts';
import { EXPIRY_TICK_MS, SKELETON_COUNT } from './orders.constants.ts';
import type { OrdersErrorState } from './orders.types.ts';
import { useOrderListData, useOrderStatusCountsData } from './use-orders-page.data.ts';

export function useOrdersPage() {
  const email = useCustomerSessionStore((state) => state.email);
  const orders = useOrderListData(email);
  const statusCounts = useOrderStatusCountsData(email);
  const basketItemCount = useBasketItemCount();
  const { newOrders, pastOrders } = toOrderGroups(orders.data ?? []);
  const hasNewOrders = newOrders.length > 0;
  const now = useNow(EXPIRY_TICK_MS, hasNewOrders);
  const statusStats = toOrderStatusStats(statusCounts.data ?? []);

  const handleRetry = () => {
    void orders.refetch();
  };

  const error: OrdersErrorState = { errorCode: toErrorCode(orders.error), onRetry: handleRetry };

  return {
    status: toOrdersPageStatus(orders.isPending, orders.isError),
    newOrders: newOrders.map((order) => toOrderCardView(order, now)),
    pastOrders: pastOrders.map((order) => toOrderCardView(order, now)),
    hasNewOrders,
    hasPastOrders: pastOrders.length > 0,
    statusStats,
    showStatusStats: statusStats.some((statusStat) => statusStat.count > 0),
    showBasketPlaceholder: !hasNewOrders && basketItemCount > 0,
    skeletonCount: SKELETON_COUNT,
    basketItemCount,
    error,
  };
}
