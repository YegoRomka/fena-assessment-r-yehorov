import { formatMinor } from '@orders/shared';

import type { OrderCurrency } from '#common/types/order-currency.js';
import type { MessageRequest } from '#modules/messages/messages.service.js';

function getOrderCreatedMessageKey(orderId: string): string {
  return `order:${orderId}:created`;
}

function getOrderCanceledMessageKey(orderId: string): string {
  return `order:${orderId}:canceled`;
}

export function buildOrderCreatedMessage(
  recipient: string,
  orderId: string,
  totalMinor: number,
  currency: OrderCurrency,
): MessageRequest {
  return {
    recipient,
    idempotencyKey: getOrderCreatedMessageKey(orderId),
    subject: `Order ${orderId} created`,
    body: `<p>Your order ${orderId} has been created.</p><p>Total: ${formatMinor(totalMinor, currency)}</p>`,
  };
}

export function buildOrderCanceledMessage(recipient: string, orderId: string): MessageRequest {
  return {
    recipient,
    idempotencyKey: getOrderCanceledMessageKey(orderId),
    subject: `Order ${orderId} canceled`,
    body: `<p>Your order ${orderId} has been canceled.</p>`,
  };
}
