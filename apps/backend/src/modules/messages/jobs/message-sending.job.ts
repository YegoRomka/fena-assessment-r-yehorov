import { Injectable, Logger } from '@nestjs/common';
import { DataSource, Raw, type EntityManager } from 'typeorm';

import { MESSAGE_FAILURE_REASON } from '#common/constants/message-failure-reasons.js';
import { Message } from '#common/entities/message.entity.js';
import { MessageStatus } from '#common/enums/message-status.js';
import { PollingJob } from '#common/jobs/polling-job.js';
import { MailProvider, type MailSendResult } from '#modules/messages/providers/mail-provider.js';

import {
  MESSAGES_BATCH_SIZE,
  MESSAGES_MAX_ATTEMPTS,
  MESSAGES_POLL_INTERVAL_MS,
  MESSAGES_RETRY_BACKOFF_FACTOR,
  MESSAGES_RETRY_BASE_DELAY_SECONDS,
} from './message-sending.constants.js';
import type { DispatchSummary } from './message-sending.types.js';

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

    if (summary.sent + summary.retried + summary.failed > 0) {
      this.logger.log(`Sent ${summary.sent}, retried ${summary.retried}, failed ${summary.failed}`);
    }
  }

  async dispatchPendingMessages(): Promise<DispatchSummary> {
    return this.dataSource.transaction(async (manager) => {
      const pendingMessages = await manager.find(Message, {
        select: { id: true, recipient: true, subject: true, body: true, attempts: true },
        where: { status: MessageStatus.Pending, nextAttemptAt: Raw((column) => `${column} <= now()`) },
        order: { nextAttemptAt: 'ASC' },
        take: MESSAGES_BATCH_SIZE,
        lock: { mode: 'pessimistic_write', onLocked: 'skip_locked' },
      });
      const summary: DispatchSummary = { sent: 0, retried: 0, failed: 0 };

      for (const message of pendingMessages) {
        const sendResult = await this.trySendMessage(message);
        const sendOutcome = await MessageSendingJob.recordSendResult(manager, message, sendResult);

        if (!sendResult.ok) {
          this.logger.warn(`Message ${message.id}, attempt ${message.attempts + 1}: ${sendResult.error}`);
        }

        summary[sendOutcome] += 1;
      }

      return summary;
    });
  }

  private async trySendMessage(message: Message): Promise<MailSendResult> {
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

  private static async recordSendResult(
    manager: EntityManager,
    message: Message,
    sendResult: MailSendResult,
  ): Promise<keyof DispatchSummary> {
    if (sendResult.ok) {
      await manager.update(
        Message,
        { id: message.id },
        {
          status: MessageStatus.Sent,
          attempts: () => 'attempts + 1',
          sentAt: () => 'now()',
          lastError: null,
          failureReason: null,
        },
      );

      return 'sent';
    }

    const attemptNumber = message.attempts + 1;

    if (sendResult.permanent || attemptNumber >= MESSAGES_MAX_ATTEMPTS) {
      await manager.update(
        Message,
        { id: message.id },
        {
          status: MessageStatus.Failed,
          attempts: () => 'attempts + 1',
          lastError: sendResult.error,
          failureReason: sendResult.reason,
        },
      );

      return 'failed';
    }

    const delaySeconds = MESSAGES_RETRY_BASE_DELAY_SECONDS * MESSAGES_RETRY_BACKOFF_FACTOR ** (attemptNumber - 1);

    await manager
      .createQueryBuilder()
      .update(Message)
      .set({
        attempts: () => 'attempts + 1',
        lastError: sendResult.error,
        failureReason: sendResult.reason,
        nextAttemptAt: () => 'now() + make_interval(secs => :delaySeconds)',
      })
      .where({ id: message.id })
      .setParameter('delaySeconds', delaySeconds)
      .execute();

    return 'retried';
  }
}
