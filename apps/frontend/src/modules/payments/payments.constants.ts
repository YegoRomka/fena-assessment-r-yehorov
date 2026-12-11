import { PaymentStatus, RefundStatus } from '@orders/shared';

import type { FailureReasonKey, PaymentStatusKey, RefundStatusKey } from './payments.types.ts';

export const PAYMENT_STATUS_KEYS: Record<PaymentStatus, PaymentStatusKey> = {
  [PaymentStatus.Pending]: 'pending',
  [PaymentStatus.Succeeded]: 'succeeded',
  [PaymentStatus.Failed]: 'failed',
  [PaymentStatus.Canceled]: 'canceled',
};

export const REFUND_STATUS_KEYS: Record<RefundStatus, RefundStatusKey> = {
  [RefundStatus.Pending]: 'pending',
  [RefundStatus.Succeeded]: 'succeeded',
  [RefundStatus.Failed]: 'failed',
};

export const FAILURE_REASON_KEYS: readonly FailureReasonKey[] = [
  'card_declined',
  'provider_unavailable',
  'refund_declined',
];
