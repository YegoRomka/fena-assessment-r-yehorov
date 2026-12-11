import type { FailedOrderMessage } from '#common/api/api-types.ts';
import { formatDateTime } from '#common/helpers/format-date-time.ts';

import { MESSAGE_FAILURE_REASON_PRIORITY } from '../order.constants.ts';
import type { FailedMessagesView, MessageFailureReason } from '../order.types.ts';

function toMessageFailureReason(messages: FailedOrderMessage[]): MessageFailureReason {
  const reasons = new Set(messages.map((message) => message.failureReason ?? 'internal'));

  return MESSAGE_FAILURE_REASON_PRIORITY.find((reason) => reasons.has(reason)) ?? 'internal';
}

export function toFailedMessagesView(messages: FailedOrderMessage[]): FailedMessagesView | null {
  const [firstMessage] = messages;

  if (!firstMessage) {
    return null;
  }

  return {
    reason: toMessageFailureReason(messages),
    recipient: firstMessage.recipient,
    messages: messages.map((message) => ({
      subject: message.subject,
      createdAt: formatDateTime(message.createdAt),
    })),
  };
}
