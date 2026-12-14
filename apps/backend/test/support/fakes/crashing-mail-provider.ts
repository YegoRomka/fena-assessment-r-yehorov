import type { MessageFailureReason } from '#common/types/message-failure-reason.js';
import { MailProvider, type MailSendResult, type OutgoingMail } from '#modules/messages/providers/mail-provider.js';

import { CRASH_ERROR, UNSTORABLE_FAILURE_REASON } from './crashing-mail-provider.constants.js';

export class CrashingMailProvider extends MailProvider {
  private sentCount = 0;

  constructor(
    private readonly mailProvider: MailProvider,
    private readonly storedResultsBeforeCrash: number,
  ) {
    super();
  }

  async sendMail(mail: OutgoingMail): Promise<MailSendResult> {
    const sendResult = await this.mailProvider.sendMail(mail);

    this.sentCount += 1;

    if (this.sentCount <= this.storedResultsBeforeCrash) {
      return sendResult;
    }

    return {
      ok: false,
      permanent: false,
      reason: UNSTORABLE_FAILURE_REASON as MessageFailureReason,
      error: CRASH_ERROR,
    };
  }
}
