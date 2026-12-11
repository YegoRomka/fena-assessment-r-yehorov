import { formatOrderNumber } from '@orders/shared';

import type { OrderSummary } from '#common/api/api-types.ts';
import { formatDateTime } from '#common/helpers/format-date-time.ts';
import { formatMoney } from '#common/helpers/format-money.ts';
import { toOrderPath } from '#common/routing/helpers/to-order-path.ts';
import { toMinutesLeft } from '#modules/orders/helpers/to-minutes-left.ts';

import type { OrderCardView } from '../orders.types.ts';

export function toOrderCardView(order: OrderSummary, now: number): OrderCardView {
  return {
    id: order.id,
    number: formatOrderNumber(order.number),
    numberValue: String(order.number),
    path: toOrderPath(order.id),
    createdAt: formatDateTime(order.createdAt),
    status: order.status,
    total: formatMoney(order.totalMinor, order.currency),
    minutesLeft: toMinutesLeft(order.expiresAt, now),
  };
}
