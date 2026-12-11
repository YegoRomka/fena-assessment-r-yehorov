import { formatOrderNumber } from '@orders/shared';

import type { OrderDetails } from '#common/api/api-types.ts';
import { formatDateTime } from '#common/helpers/format-date-time.ts';

import type { OrderHeaderView } from '../order.types.ts';
import { formatCountdown } from './format-countdown.ts';

export function toOrderHeaderView(order: OrderDetails, now: number): OrderHeaderView {
  return {
    number: formatOrderNumber(order.number),
    numberValue: String(order.number),
    status: order.status,
    createdAt: formatDateTime(order.createdAt),
    countdown: formatCountdown(order.expiresAt, now),
  };
}
