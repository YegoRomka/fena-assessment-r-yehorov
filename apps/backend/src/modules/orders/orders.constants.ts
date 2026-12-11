import { OrderStatus } from '@orders/shared';

export const ORDER_STATUSES = Object.values(OrderStatus).filter((value) => typeof value === 'number');

export const MAIL_TIME_ZONE = 'Europe/London';

export const MAIL_STYLE = {
  table: 'width:100%;border-collapse:collapse;margin:16px 0;font-size:14px',
  headCell: 'padding:8px 10px;border-bottom:2px solid #dbe0d6;background:#f0f1ea;font-weight:bold',
  cell: 'padding:8px 10px;border-bottom:1px solid #dbe0d6',
  totalCell: 'padding:10px;border-top:2px solid #dbe0d6;font-weight:bold',
  infoLabel: 'padding:4px 16px 4px 0;color:#505d53;white-space:nowrap;vertical-align:top',
  infoValue: 'padding:4px 0',
  heading: 'margin:24px 0 0;font-size:16px',
  reference: 'margin:24px 0 0;color:#505d53;font-size:12px',
} as const;

export const PAYMENT_WINDOW_START_SQL = 'now() - make_interval(mins => :paymentWindow)';
