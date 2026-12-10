import type { REFUND_REASONS } from '#common/constants/refund-reasons.js';

export type RefundReason = (typeof REFUND_REASONS)[number];
