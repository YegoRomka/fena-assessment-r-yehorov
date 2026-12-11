import { HttpStatus, Injectable } from '@nestjs/common';

import { MESSAGE_FAILURE_REASON } from '#common/constants/message-failure-reasons.js';
import type { MessageFailureReason } from '#common/types/message-failure-reason.js';
import { getMockMailProviderConfig } from '#config/mail.js';

import { MailProvider, type MailSendResult, type OutgoingMail } from './mail-provider.js';
import { RECIPIENT_REJECTED_STATUS, TEMPORARY_FAILURE_STATUSES } from './mock-mail.constants.js';

@Injectable()
export class MockMailProvider extends MailProvider {
  private readonly config = getMockMailProviderConfig();

  async sendMail(mail: OutgoingMail): Promise<MailSendResult> {
    let response: Response;

    try {
      response = await fetch(new URL('/v1/messages', this.config.baseUrl), {
        method: 'POST',
        headers: {
          authorization: `Bearer ${this.config.apiKey}`,
          'content-type': 'application/json',
          'idempotency-key': mail.id,
        },
        body: JSON.stringify({ to: mail.recipient, subject: mail.subject, html: mail.body }),
        signal: AbortSignal.timeout(this.config.timeoutMs),
      });
    } catch (error) {
      return {
        ok: false,
        permanent: false,
        reason: MESSAGE_FAILURE_REASON.ProviderUnavailable,
        error: `Mail provider unreachable: ${MockMailProvider.describeCause(error)}`,
      };
    }

    if (response.ok) {
      return { ok: true };
    }

    const responseStatus = response.status as HttpStatus;
    const responseBody: unknown = await response.json().catch(() => null);
    const isTemporary =
      responseStatus >= HttpStatus.INTERNAL_SERVER_ERROR || TEMPORARY_FAILURE_STATUSES.has(responseStatus);

    return {
      ok: false,
      permanent: !isTemporary,
      reason: MockMailProvider.toFailureReason(responseStatus, isTemporary),
      error: `Mail provider answered ${MockMailProvider.describeError(responseStatus, responseBody)}`,
    };
  }

  private static toFailureReason(responseStatus: HttpStatus, isTemporary: boolean): MessageFailureReason {
    if (isTemporary) {
      return MESSAGE_FAILURE_REASON.ProviderUnavailable;
    }

    return responseStatus === RECIPIENT_REJECTED_STATUS
      ? MESSAGE_FAILURE_REASON.RecipientRejected
      : MESSAGE_FAILURE_REASON.Internal;
  }

  private static describeCause(error: unknown): string {
    if (!(error instanceof Error)) {
      return String(error);
    }

    const { cause } = error;

    if (!(cause instanceof Error)) {
      return error.message;
    }

    const causeCode = 'code' in cause && typeof cause.code === 'string' ? cause.code : null;

    return `${error.message} (${causeCode ?? cause.message})`;
  }

  private static describeError(responseStatus: number, responseBody: unknown): string {
    const error =
      typeof responseBody === 'object' && responseBody !== null && 'error' in responseBody ? responseBody.error : null;

    if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
      return `${responseStatus}: ${error.message}`;
    }

    return String(responseStatus);
  }
}
