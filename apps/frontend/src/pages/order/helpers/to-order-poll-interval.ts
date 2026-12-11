import { OrderStatus, PaymentStatus } from '@orders/shared';

import type { OrderDetails } from '#common/api/api-types.ts';

import { NEW_ORDER_POLL_MS, PENDING_POLL_MS } from '../order.constants.ts';
import { hasPendingRefund } from './has-pending-refund.ts';

export function toOrderPollInterval(order: OrderDetails | undefined, now: number): number | false {
  if (!order) {
    return false;
  }

  if (order.payments.some((payment) => payment.status === PaymentStatus.Pending) || hasPendingRefund(order)) {
    return PENDING_POLL_MS;
  }

  if (order.status !== OrderStatus.New) {
    return false;
  }

  const msLeft = order.expiresAt ? new Date(order.expiresAt).getTime() - now : NEW_ORDER_POLL_MS;

  return Math.min(NEW_ORDER_POLL_MS, Math.max(msLeft, PENDING_POLL_MS));
}
