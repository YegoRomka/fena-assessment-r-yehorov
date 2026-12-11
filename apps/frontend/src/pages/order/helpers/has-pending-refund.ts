import { RefundStatus } from '@orders/shared';

import type { OrderDetails } from '#common/api/api-types.ts';

export function hasPendingRefund(order: OrderDetails): boolean {
  return order.payments.some((payment) => payment.refunds.some((refund) => refund.status === RefundStatus.Pending));
}
