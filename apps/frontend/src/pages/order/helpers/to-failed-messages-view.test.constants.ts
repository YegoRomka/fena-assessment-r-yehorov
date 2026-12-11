import type { FailedOrderMessage } from '#common/api/api-types.ts';

import type { MessageFailureReason } from '../order.types.ts';

export const RECIPIENT = 'alice@example.com';

export const OTHER_RECIPIENT = 'bob@example.com';

export const BASE_FAILED_MESSAGE: FailedOrderMessage = {
  subject: 'Order created',
  recipient: RECIPIENT,
  failureReason: 'internal',
  createdAt: '2026-12-11T09:55:00.000Z',
};

export const SECOND_MESSAGE_SUBJECT = 'Order canceled';

export const SECOND_MESSAGE_CREATED_AT = '2026-12-11T09:58:00.000Z';

export const REASON_PRIORITY_CASES: readonly {
  name: string;
  reasons: FailedOrderMessage['failureReason'][];
  expected: MessageFailureReason;
}[] = [
  {
    name: 'a rejected recipient over an unavailable provider',
    reasons: ['provider_unavailable', 'recipient_rejected'],
    expected: 'recipient_rejected',
  },
  {
    name: 'an unavailable provider over an internal error',
    reasons: ['internal', 'provider_unavailable'],
    expected: 'provider_unavailable',
  },
  { name: 'an internal error for a message without a reason', reasons: [null], expected: 'internal' },
];
