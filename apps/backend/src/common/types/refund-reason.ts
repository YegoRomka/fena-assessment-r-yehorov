import type { REFUND_REASON } from '#common/constants/refund-reasons.js';

export type RefundReason = (typeof REFUND_REASON)[keyof typeof REFUND_REASON];
