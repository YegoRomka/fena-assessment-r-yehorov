import { describe, expect, it } from 'vitest';

import { formatDateTime } from '#common/helpers/format-date-time.ts';

import {
  BASE_FAILED_MESSAGE,
  OTHER_RECIPIENT,
  REASON_PRIORITY_CASES,
  RECIPIENT,
  SECOND_MESSAGE_CREATED_AT,
  SECOND_MESSAGE_SUBJECT,
} from './to-failed-messages-view.test.constants.ts';
import { toFailedMessagesView } from './to-failed-messages-view.ts';

describe('toFailedMessagesView', () => {
  it('gives none for an empty list', () => {
    expect(toFailedMessagesView([])).toBeNull();
  });

  it.each(REASON_PRIORITY_CASES)('gives $name', ({ reasons, expected }) => {
    const messages = reasons.map((failureReason) => ({ ...BASE_FAILED_MESSAGE, failureReason }));

    expect(toFailedMessagesView(messages)?.reason).toBe(expected);
  });

  it('gives the recipient of the first message and every message in order', () => {
    const secondMessage = {
      ...BASE_FAILED_MESSAGE,
      subject: SECOND_MESSAGE_SUBJECT,
      recipient: OTHER_RECIPIENT,
      createdAt: SECOND_MESSAGE_CREATED_AT,
    };
    const view = toFailedMessagesView([BASE_FAILED_MESSAGE, secondMessage]);

    expect(view?.recipient).toBe(RECIPIENT);
    expect(view?.messages).toEqual([
      { subject: BASE_FAILED_MESSAGE.subject, createdAt: formatDateTime(BASE_FAILED_MESSAGE.createdAt) },
      { subject: SECOND_MESSAGE_SUBJECT, createdAt: formatDateTime(SECOND_MESSAGE_CREATED_AT) },
    ]);
  });
});
