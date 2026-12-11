import { PaymentStatus } from '@orders/shared';

import type { PaymentNoticeStatus } from '../order.types.ts';

export const LAST_PAYMENT_CASES: readonly { paymentStatus: PaymentStatus; expected: PaymentNoticeStatus }[] = [
  { paymentStatus: PaymentStatus.Pending, expected: 'checking' },
  { paymentStatus: PaymentStatus.Succeeded, expected: 'succeeded' },
  { paymentStatus: PaymentStatus.Failed, expected: 'failed' },
  { paymentStatus: PaymentStatus.Canceled, expected: 'canceled' },
];

export const SUCCEEDED_NOTICE_STATUS: PaymentNoticeStatus = 'succeeded';
