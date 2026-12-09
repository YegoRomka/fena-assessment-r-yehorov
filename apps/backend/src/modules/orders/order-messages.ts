import { formatMinor } from '@orders/shared';

import type { OrderCurrency } from '#common/types/order-currency.js';
import type { MessageRequest } from '#modules/messages/messages.service.js';

export function orderCreatedMessageKey(orderId: string): string {
  return `order:${orderId}:created`;
}

export function orderCanceledMessageKey(orderId: string): string {
  return `order:${orderId}:canceled`;
}

export function orderCreatedMessage(
  recipient: string,
  orderId: string,
  totalMinor: number,
  currency: OrderCurrency,
): MessageRequest {
  return {
    recipient,
    idempotencyKey: orderCreatedMessageKey(orderId),
    subject: `Order ${orderId} created`,
    body: `<p>Your order ${orderId} has been created.</p><p>Total: ${formatMinor(totalMinor, currency)}</p>`,
  };
}

export function orderCanceledMessage(recipient: string, orderId: string): MessageRequest {
  return {
    recipient,
    idempotencyKey: orderCanceledMessageKey(orderId),
    subject: `Order ${orderId} canceled`,
    body: `<p>Your order ${orderId} has been canceled.</p>`,
  };
}
