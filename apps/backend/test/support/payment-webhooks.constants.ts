export const PaymentEventType = {
  Succeeded: 'payment.succeeded',
  Failed: 'payment.failed',
  Canceled: 'payment.canceled',
} as const;

export const RefundEventType = {
  Succeeded: 'refund.succeeded',
  Failed: 'refund.failed',
} as const;

export const FAKE_EVENT_ID_PREFIX = 'evt_';

export const MS_PER_SECOND = 1_000;

export const SIGNATURE_ALGORITHM = 'sha256';

export const SIGNATURE_ENCODING = 'hex';
