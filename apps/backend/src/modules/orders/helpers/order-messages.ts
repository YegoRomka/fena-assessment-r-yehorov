import { randomUUID } from 'node:crypto';
import { formatMinor, OrderStatus, PaymentStatus, RefundStatus } from '@orders/shared';

import { escapeHtml } from '#common/helpers/escape-html.js';
import type { OrderCurrency } from '#common/types/order-currency.js';
import type { MessageRequest } from '#modules/messages/messages.service.js';

import type { OrderDetails, PaymentView } from '../orders.dto.js';

const MAIL_TIME_ZONE = 'Europe/London';

const MAIL_STYLE = {
  table: 'width:100%;border-collapse:collapse;margin:16px 0;font-size:14px',
  headCell: 'padding:8px 10px;border-bottom:2px solid #dbe0d6;background:#f0f1ea;font-weight:bold',
  cell: 'padding:8px 10px;border-bottom:1px solid #dbe0d6',
  totalCell: 'padding:10px;border-top:2px solid #dbe0d6;font-weight:bold',
  infoLabel: 'padding:4px 16px 4px 0;color:#505d53;white-space:nowrap;vertical-align:top',
  infoValue: 'padding:4px 0',
  heading: 'margin:24px 0 0;font-size:16px',
} as const;

interface MailColumn {
  label: string;
  numeric?: boolean;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: MAIL_TIME_ZONE,
  timeZoneName: 'short',
});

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

function getOrderStatementMessageKey(orderId: string): string {
  return `order:${orderId}:statement:${randomUUID()}`;
}

function formatMailDate(date: Date): string {
  return dateFormat.format(date);
}

function renderCellStyle(baseStyle: string, numeric = false): string {
  return numeric ? `${baseStyle};text-align:right;white-space:nowrap` : `${baseStyle};text-align:left`;
}

function renderTable(columns: MailColumn[], rows: string[][], footer: string[] | null = null): string {
  const head = columns
    .map((column) => `<th style="${renderCellStyle(MAIL_STYLE.headCell, column.numeric)}">${column.label}</th>`)
    .join('');
  const renderRow = (cells: string[], style: string): string =>
    `<tr>${cells.map((cell, index) => `<td style="${renderCellStyle(style, columns[index]?.numeric)}">${cell}</td>`).join('')}</tr>`;
  const body = rows.map((cells) => renderRow(cells, MAIL_STYLE.cell)).join('');
  const foot = footer ? renderRow(footer, MAIL_STYLE.totalCell) : '';

  return `<table style="${MAIL_STYLE.table}"><thead><tr>${head}</tr></thead><tbody>${body}${foot}</tbody></table>`;
}

function renderInfo(rows: [string, string][]): string {
  const body = rows
    .map(
      ([label, value]) =>
        `<tr><td style="${MAIL_STYLE.infoLabel}">${label}</td><td style="${MAIL_STYLE.infoValue}">${value}</td></tr>`,
    )
    .join('');

  return `<table style="border-collapse:collapse;margin:16px 0;font-size:14px"><tbody>${body}</tbody></table>`;
}

function renderHeading(text: string): string {
  return `<h2 style="${MAIL_STYLE.heading}">${text}</h2>`;
}

function renderOrderItems(order: OrderDetails): string {
  const formatMoney = (amountMinor: number): string => formatMinor(amountMinor, order.currency);
  const { totals } = order;

  return renderTable(
    [
      { label: 'Product' },
      { label: 'Quantity', numeric: true },
      { label: 'Unit price excl. VAT', numeric: true },
      { label: 'Subtotal', numeric: true },
      { label: 'Discount', numeric: true },
      { label: `VAT ${order.vatRatePercentage}%`, numeric: true },
      { label: 'Total', numeric: true },
    ],
    order.items.map((item) => [
      escapeHtml(item.name),
      String(item.quantity),
      formatMoney(item.unitPriceMinor),
      formatMoney(item.subtotalMinor),
      formatMoney(item.discountMinor),
      formatMoney(item.vatMinor),
      formatMoney(item.totalMinor),
    ]),
    [
      'Total',
      '',
      '',
      formatMoney(totals.subtotalMinor),
      formatMoney(totals.discountMinor),
      formatMoney(totals.vatMinor),
      formatMoney(totals.totalMinor),
    ],
  );
}

function renderOrderCoupon(order: OrderDetails): string {
  if (!order.coupon) {
    return '';
  }

  return `<p>Coupon ${escapeHtml(order.coupon.code)}: ${order.coupon.discountPercentage}% off.</p>`;
}

function renderOrderInfo(order: OrderDetails): string {
  const rows: [string, string][] = [
    ['Order', order.id],
    ['Status', OrderStatus[order.status]],
    ['Created', formatMailDate(order.createdAt)],
    ['Delivery country', order.deliveryCountry],
  ];

  if (order.expiresAt) {
    rows.push(['Pay before', formatMailDate(order.expiresAt)]);
  }

  return renderInfo(rows);
}

function renderPaymentRefunds(payment: PaymentView): string {
  if (payment.refunds.length === 0) {
    return '';
  }

  return payment.refunds.map((refund) => `${RefundStatus[refund.status]} (${escapeHtml(refund.reason)})`).join(', ');
}

function renderOrderPayments(order: OrderDetails): string {
  if (order.payments.length === 0) {
    return `${renderHeading('Payments')}<p>No payments yet.</p>`;
  }

  return (
    renderHeading('Payments') +
    renderTable(
      [
        { label: 'Date' },
        { label: 'Provider' },
        { label: 'Status' },
        { label: 'Refunds' },
        { label: 'Amount', numeric: true },
      ],
      order.payments.map((payment) => [
        formatMailDate(payment.createdAt),
        escapeHtml(payment.provider),
        PaymentStatus[payment.status],
        renderPaymentRefunds(payment),
        formatMinor(payment.amountMinor, payment.currency),
      ]),
    )
  );
}

function renderOrder(order: OrderDetails): string {
  return renderOrderItems(order) + renderOrderCoupon(order);
}

export function buildOrderCreatedMessage(recipient: string, order: OrderDetails): MessageRequest {
  const payBefore = order.expiresAt ? ` Please pay before ${formatMailDate(order.expiresAt)}.` : '';

  return {
    recipient,
    idempotencyKey: getOrderCreatedMessageKey(order.id),
    subject: `Order ${order.id} created`,
    body: `<p>Your order ${order.id} has been created.${payBefore}</p>${renderOrder(order)}`,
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
  return {
    recipient,
    idempotencyKey: getOrderPaidMessageKey(order.id),
    subject: `Order ${order.id} confirmed`,
    body: `<p>Thank you for your payment. Your order ${order.id} is confirmed.</p>${renderOrder(order)}`,
  };
}

export function buildOrderStatementMessage(recipient: string, order: OrderDetails): MessageRequest {
  return {
    recipient,
    idempotencyKey: getOrderStatementMessageKey(order.id),
    subject: `Statement for order ${order.id}`,
    body: [
      `<p>Here is the statement for your order ${order.id} as of ${formatMailDate(new Date())}.</p>`,
      renderOrderInfo(order),
      renderHeading('Items'),
      renderOrder(order),
      renderOrderPayments(order),
    ].join(''),
  };
}
