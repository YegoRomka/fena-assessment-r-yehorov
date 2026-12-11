import type { OrderStatusCount } from '#common/api/api-types.ts';

import { STATUS_STATS_ORDER } from '../orders.constants.ts';
import type { OrderStatusStatView } from '../orders.types.ts';

export function toOrderStatusStats(statusCounts: OrderStatusCount[]): OrderStatusStatView[] {
  const countByStatus = new Map(statusCounts.map((statusCount) => [statusCount.status, statusCount.count]));

  return STATUS_STATS_ORDER.map((status) => ({ status, count: countByStatus.get(status) ?? 0 }));
}
