import { OrderStatus, PaymentStatus } from '@orders/shared';

import type { OrderDetails } from '#common/api/api-types.ts';

import type { PaymentNoticeStatus } from '../order.types.ts';

export function toPaymentNoticeStatus(order: OrderDetails): PaymentNoticeStatus | null {
  if (order.status === OrderStatus.Paid || order.status === OrderStatus.Refunded) {
    return 'succeeded';
  }

  const lastPayment = order.payments.at(-1);

  switch (lastPayment?.status) {
    case PaymentStatus.Pending:
      return 'checking';
    case PaymentStatus.Succeeded:
      return 'succeeded';
    case PaymentStatus.Failed:
      return 'failed';
    case PaymentStatus.Canceled:
      return 'canceled';
    default:
      return null;
  }
}
