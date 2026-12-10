import { formatMinor } from '@orders/shared';

import { escapeHtml } from '#common/helpers/escape-html.js';
import type { OrderCurrency } from '#common/types/order-currency.js';
import type { MessageRequest } from '#modules/messages/messages.service.js';

import type { OrderDetails } from '../orders.dto.js';

function getOrderCreatedMessageKey(orderId: string): string {
  return `order:${orderId}:created`;
}

function getOrderCanceledMessageKey(orderId: string): string {
  return `order:${orderId}:canceled`;
}

function getOrderExpiredMessageKey(orderId: string): string {
  return `order:${orderId}:expired`;
}

function getOrderRefundedMessageKey(orderId: string): string {
  return `order:${orderId}:refunded`;
}

function getPaymentRefundedMessageKey(paymentId: string): string {
  return `payment:${paymentId}:refunded`;
}

function getOrderPaidMessageKey(orderId: string): string {
  return `order:${orderId}:paid`;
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

export function buildOrderExpiredMessage(recipient: string, orderId: string): MessageRequest {
  return {
    recipient,
    idempotencyKey: getOrderExpiredMessageKey(orderId),
    subject: `Order ${orderId} expired`,
    body: `<p>Your order ${orderId} has expired because it was not paid in time.</p>`,
  };
}

export function buildOrderRefundedMessage(
  recipient: string,
  orderId: string,
  refundedMinor: number,
  currency: OrderCurrency,
): MessageRequest {
  return {
    recipient,
    idempotencyKey: getOrderRefundedMessageKey(orderId),
    subject: `Order ${orderId} refunded`,
    body: `<p>Your order ${orderId} has been refunded.</p><p>Refunded: ${formatMinor(refundedMinor, currency)}</p>`,
  };
}

export function buildPaymentRefundedMessage(
  recipient: string,
  orderId: string,
  paymentId: string,
  refundedMinor: number,
  currency: OrderCurrency,
): MessageRequest {
  return {
    recipient,
    idempotencyKey: getPaymentRefundedMessageKey(paymentId),
    subject: `Payment for order ${orderId} refunded`,
    body:
      `<p>We received a payment for order ${orderId} that could not be accepted, so it has been refunded.</p>` +
      `<p>Refunded: ${formatMinor(refundedMinor, currency)}</p>`,
  };
}

export function buildOrderPaidMessage(recipient: string, order: OrderDetails): MessageRequest {
  const formatMoney = (amountMinor: number): string => formatMinor(amountMinor, order.currency);
  const lines = order.items
    .map(
      (item) =>
        `<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${formatMoney(item.unitPriceMinor)}</td>` +
        `<td>${formatMoney(item.subtotalMinor)}</td><td>${formatMoney(item.discountMinor)}</td>` +
        `<td>${formatMoney(item.vatMinor)}</td><td>${formatMoney(item.totalMinor)}</td></tr>`,
    )
    .join('');
  const coupon = order.coupon ? `<p>Coupon: ${escapeHtml(order.coupon.code)}</p>` : '';
  const { totals } = order;

  return {
    recipient,
    idempotencyKey: getOrderPaidMessageKey(order.id),
    subject: `Order ${order.id} confirmed`,
    body: [
      `<p>Thank you for your payment. Your order ${order.id} is confirmed.</p>`,
      '<table><tr><th>Product</th><th>Quantity</th><th>Unit price</th><th>Subtotal</th><th>Discount</th>' +
        '<th>VAT</th><th>Total</th></tr>',
      `${lines}</table>`,
      coupon,
      `<p>Subtotal: ${formatMoney(totals.subtotalMinor)}</p>`,
      `<p>Discount: ${formatMoney(totals.discountMinor)}</p>`,
      `<p>VAT (${order.vatRatePercentage}%): ${formatMoney(totals.vatMinor)}</p>`,
      `<p>Total paid: ${formatMoney(totals.totalMinor)}</p>`,
    ].join(''),
  };
}
