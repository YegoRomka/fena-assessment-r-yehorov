import { OrderStatus } from '@orders/shared';

import { REFUND_REASON } from '#common/constants/refund-reasons.js';
import type { RefundReason } from '#common/types/refund-reason.js';

export const REFUND_REASON_BY_ORDER_STATUS: Partial<Record<OrderStatus, RefundReason>> = {
  [OrderStatus.Expired]: REFUND_REASON.OrderExpired,
  [OrderStatus.Canceled]: REFUND_REASON.OrderCanceled,
};
