import { Injectable, Logger } from '@nestjs/common';
import { DataSource, MoreThanOrEqual, Raw } from 'typeorm';

import { MESSAGE_FAILURE_REASON } from '#common/constants/message-failure-reasons.js';
import { Message } from '#common/entities/message.entity.js';
import { MessageStatus } from '#common/enums/message-status.js';
import { PollingJob } from '#common/jobs/polling-job.js';
import { MailProvider, type MailSendResult } from '#modules/messages/providers/mail-provider.js';

import {
  ABANDONED_MESSAGE_ERROR,
  MESSAGES_BATCH_SIZE,
  MESSAGES_LEASE_SECONDS,
  MESSAGES_MAX_ATTEMPTS,
  MESSAGES_POLL_INTERVAL_MS,
  MESSAGES_RETRY_BACKOFF_FACTOR,
  MESSAGES_RETRY_BASE_DELAY_SECONDS,
} from './message-sending.constants.js';
import type { DispatchSummary, LeasedMessage, SendOutcome } from './message-sending.types.js';

@Injectable()
export class MessageSendingJob extends PollingJob {
  protected readonly logger = new Logger(MessageSendingJob.name);
  protected readonly pollIntervalMs = MESSAGES_POLL_INTERVAL_MS;

  constructor(
    private readonly dataSource: DataSource,
    private readonly mailProvider: MailProvider,
  ) {
    super();
  }

  protected async runBatch(): Promise<void> {
    const summary = await this.dispatchPendingMessages();

    if (summary.sent + summary.retried + summary.failed + summary.abandoned + summary.stale > 0) {
      this.logger.log(
        `Sent ${summary.sent}, retried ${summary.retried}, failed ${summary.failed}, ` +
          `abandoned ${summary.abandoned}, stale ${summary.stale}`,
      );
    }
  }

  async dispatchPendingMessages(): Promise<DispatchSummary> {
    const summary: DispatchSummary = { sent: 0, retried: 0, failed: 0, abandoned: 0, stale: 0 };

    summary.abandoned = await this.failAbandonedMessages();

    let leasedMessages: LeasedMessage[];

    do {
      leasedMessages = await this.leasePendingMessages();

      for (const message of leasedMessages) {
        const sendOutcome = await this.sendLeasedMessage(message);

        if (sendOutcome) {
          summary[sendOutcome] += 1;
        }
      }
    } while (leasedMessages.length === MESSAGES_BATCH_SIZE && !this.isStopped);

    return summary;
  }

  async leasePendingMessages(): Promise<LeasedMessage[]> {
    const dueMessagesQuery = this.dataSource
      .createQueryBuilder(Message, 'm')
      .select('m.id')
      .where('m.status = :pendingStatus')
      .andWhere('m.nextAttemptAt <= now()')
      .orderBy('m.nextAttemptAt', 'ASC')
      .limit(MESSAGES_BATCH_SIZE)
      .setLock('pessimistic_write')
      .setOnLocked('skip_locked');
    const updateResult = await this.dataSource
      .createQueryBuilder()
      .update(Message)
      .set({
        attempts: () => 'attempts + 1',
        nextAttemptAt: () => 'now() + make_interval(secs => :leaseSeconds)',
      })
      .where(`id IN (${dueMessagesQuery.getQuery()})`)
      .andWhere('status = :pendingStatus')
      .setParameters({ pendingStatus: MessageStatus.Pending, leaseSeconds: MESSAGES_LEASE_SECONDS })
      .returning('id, recipient, subject, body, attempts, resend_count AS "resendCount"')
      .updateEntity(false)
      .execute();

    return updateResult.raw as LeasedMessage[];
  }

  private async failAbandonedMessages(): Promise<number> {
    const updateResult = await this.dataSource.manager.update(
      Message,
      {
        status: MessageStatus.Pending,
        nextAttemptAt: Raw((column) => `${column} <= now()`),
        attempts: MoreThanOrEqual(MESSAGES_MAX_ATTEMPTS),
      },
      {
        status: MessageStatus.Failed,
        lastError: ABANDONED_MESSAGE_ERROR,
        failureReason: MESSAGE_FAILURE_REASON.Internal,
      },
    );

    return updateResult.affected ?? 0;
  }

  private async sendLeasedMessage(message: LeasedMessage): Promise<SendOutcome | null> {
    const sendResult = await this.trySendMessage(message);

    if (!sendResult.ok) {
      this.logger.warn(`Message ${message.id}, attempt ${message.attempts}: ${sendResult.error}`);
    }

    try {
      return await this.recordSendResult(message, sendResult);
    } catch (error) {
      this.logger.error(
        `Message ${message.id}: result not stored, sent again after the lease: ` +
          `${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
      );

      return null;
    }
  }

  private async trySendMessage(message: LeasedMessage): Promise<MailSendResult> {
    try {
      return await this.mailProvider.sendMail(message);
    } catch (error) {
      return {
        ok: false,
        permanent: false,
        reason: MESSAGE_FAILURE_REASON.Internal,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  private async recordSendResult(message: LeasedMessage, sendResult: MailSendResult): Promise<SendOutcome> {
    const leasedMessage = {
      id: message.id,
      status: MessageStatus.Pending,
      attempts: message.attempts,
      resendCount: message.resendCount,
    };

    if (sendResult.ok) {
      const updateResult = await this.dataSource.manager.update(Message, leasedMessage, {
        status: MessageStatus.Sent,
        sentAt: () => 'now()',
        lastError: null,
        failureReason: null,
      });

      return updateResult.affected ? 'sent' : 'stale';
    }

    if (sendResult.permanent || message.attempts >= MESSAGES_MAX_ATTEMPTS) {
      const updateResult = await this.dataSource.manager.update(Message, leasedMessage, {
        status: MessageStatus.Failed,
        lastError: sendResult.error,
        failureReason: sendResult.reason,
      });

      return updateResult.affected ? 'failed' : 'stale';
    }

    const delaySeconds = MESSAGES_RETRY_BASE_DELAY_SECONDS * MESSAGES_RETRY_BACKOFF_FACTOR ** (message.attempts - 1);
    const updateResult = await this.dataSource
      .createQueryBuilder()
      .update(Message)
      .set({
        lastError: sendResult.error,
        failureReason: sendResult.reason,
        nextAttemptAt: () => 'now() + make_interval(secs => :delaySeconds)',
      })
      .where(leasedMessage)
      .setParameter('delaySeconds', delaySeconds)
      .execute();

    return updateResult.affected ? 'retried' : 'stale';
  }
}
