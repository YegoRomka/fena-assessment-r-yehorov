import { formatMinor } from '@orders/shared';

import type { OrderCurrency } from '#common/types/order-currency.js';
import type { MessageRequest } from '#modules/messages/messages.types.js';
import type { OrderDetails } from '#modules/orders/orders.dto.js';
import type { OrderReference } from '#modules/orders/orders.types.js';

import {
  formatMailDate,
  renderHeading,
  renderOrder,
  renderOrderInfo,
  renderOrderPayments,
  renderOrderReference,
} from './order-mail-rendering.js';
import {
  getOrderCanceledMessageKey,
  getOrderCreatedMessageKey,
  getOrderExpiredMessageKey,
  getOrderPaidMessageKey,
  getOrderRefundedMessageKey,
  getOrderStatementMessageKey,
  getPaymentRefundedMessageKey,
} from './order-message-keys.js';

export function buildOrderCreatedMessage(recipient: string, order: OrderDetails): MessageRequest {
  const orderNumber = String(order.number);
  const payBefore = order.expiresAt ? ` Please pay before ${formatMailDate(order.expiresAt)}.` : '';

  return {
    recipient,
    idempotencyKey: getOrderCreatedMessageKey(order.id),
    subject: `Order ${orderNumber} created`,
    body: `<p>Your order ${orderNumber} has been created.${payBefore}</p>${renderOrder(order)}${renderOrderReference(order)}`,
  };
}

export function buildOrderCanceledMessage(recipient: string, order: OrderReference): MessageRequest {
  const orderNumber = String(order.number);

  return {
    recipient,
    idempotencyKey: getOrderCanceledMessageKey(order.id),
    subject: `Order ${orderNumber} canceled`,
    body: `<p>Your order ${orderNumber} has been canceled.</p>${renderOrderReference(order)}`,
  };
}

export function buildOrderExpiredMessage(recipient: string, order: OrderReference): MessageRequest {
  const orderNumber = String(order.number);

  return {
    recipient,
    idempotencyKey: getOrderExpiredMessageKey(order.id),
    subject: `Order ${orderNumber} expired`,
    body: `<p>Your order ${orderNumber} has expired because it was not paid in time.</p>${renderOrderReference(order)}`,
  };
}

export function buildOrderRefundedMessage(
  recipient: string,
  order: OrderReference,
  refundedMinor: number,
  currency: OrderCurrency,
): MessageRequest {
  const orderNumber = String(order.number);

  return {
    recipient,
    idempotencyKey: getOrderRefundedMessageKey(order.id),
    subject: `Order ${orderNumber} refunded`,
    body:
      `<p>Your order ${orderNumber} has been refunded.</p>` +
      `<p>Refunded: ${formatMinor(refundedMinor, currency)}</p>${renderOrderReference(order)}`,
  };
}

export function buildPaymentRefundedMessage(
  recipient: string,
  order: OrderReference,
  paymentId: string,
  refundedMinor: number,
  currency: OrderCurrency,
): MessageRequest {
  const orderNumber = String(order.number);

  return {
    recipient,
    idempotencyKey: getPaymentRefundedMessageKey(paymentId),
    subject: `Payment for order ${orderNumber} refunded`,
    body:
      `<p>We received a payment for order ${orderNumber} that could not be accepted, so it has been refunded.</p>` +
      `<p>Refunded: ${formatMinor(refundedMinor, currency)}</p>${renderOrderReference(order)}`,
  };
}

export function buildOrderPaidMessage(recipient: string, order: OrderDetails): MessageRequest {
  const orderNumber = String(order.number);

  return {
    recipient,
    idempotencyKey: getOrderPaidMessageKey(order.id),
    subject: `Order ${orderNumber} confirmed`,
    body: `<p>Thank you for your payment. Your order ${orderNumber} is confirmed.</p>${renderOrder(order)}${renderOrderReference(order)}`,
  };
}

export function buildOrderStatementMessage(recipient: string, order: OrderDetails): MessageRequest {
  const orderNumber = String(order.number);

  return {
    recipient,
    idempotencyKey: getOrderStatementMessageKey(order.id),
    subject: `Statement for order ${orderNumber}`,
    body: [
      `<p>Here is the statement for your order ${orderNumber} as of ${formatMailDate(new Date())}.</p>`,
      renderOrderInfo(order),
      renderHeading('Items'),
      renderOrder(order),
      renderOrderPayments(order),
    ].join(''),
  };
}
