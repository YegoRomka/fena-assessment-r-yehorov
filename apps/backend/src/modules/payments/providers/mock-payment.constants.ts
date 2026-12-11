import { PaymentStatus, RefundStatus } from '@orders/shared';

import type { ProviderEventType } from './payment-provider.js';

export const SIGNATURE_HEADER = 'x-mock-signature';

export const PAYMENT_STATUS_BY_NAME: Record<string, PaymentStatus> = {
  pending: PaymentStatus.Pending,
  succeeded: PaymentStatus.Succeeded,
  failed: PaymentStatus.Failed,
  canceled: PaymentStatus.Canceled,
};

export const REFUND_STATUS_BY_NAME: Record<string, RefundStatus> = {
  pending: RefundStatus.Pending,
  succeeded: RefundStatus.Succeeded,
  failed: RefundStatus.Failed,
};

export const SUPPORTED_EVENT_TYPES: readonly ProviderEventType[] = [
  'payment.succeeded',
  'payment.failed',
  'payment.canceled',
  'refund.succeeded',
  'refund.failed',
];
