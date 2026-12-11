import { formatMinor, OrderStatus, PaymentStatus, RefundStatus } from '@orders/shared';

import { escapeHtml } from '#common/helpers/escape-html.js';
import { MAIL_STYLE, MAIL_TIME_ZONE } from '#modules/orders/messages/order-messages.constants.js';
import type { MailColumn } from '#modules/orders/messages/order-messages.types.js';
import type { OrderDetails, PaymentView } from '#modules/orders/orders.dto.js';
import type { OrderReference } from '#modules/orders/orders.types.js';

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: MAIL_TIME_ZONE,
  timeZoneName: 'short',
});

export function formatMailDate(date: Date): string {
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

export function renderHeading(text: string): string {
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

export function renderOrderInfo(order: OrderDetails): string {
  const rows: [string, string][] = [
    ['Order number', String(order.number)],
    ['Order ID', order.id],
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

export function renderOrderPayments(order: OrderDetails): string {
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

export function renderOrderReference(order: OrderReference): string {
  return `<p style="${MAIL_STYLE.reference}">Order ID: ${order.id}</p>`;
}

export function renderOrder(order: OrderDetails): string {
  return renderOrderItems(order) + renderOrderCoupon(order);
}
