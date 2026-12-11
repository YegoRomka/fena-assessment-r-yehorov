import { OrderStatus } from '@orders/shared';

import type { RefundReason } from '#common/types/refund-reason.js';

export const REFUND_REASON_BY_ORDER_STATUS: Partial<Record<OrderStatus, RefundReason>> = {
  [OrderStatus.Expired]: 'order_expired',
  [OrderStatus.Canceled]: 'order_canceled',
};
