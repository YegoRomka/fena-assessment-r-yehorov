import { Injectable, Logger, type BeforeApplicationShutdown, type OnApplicationBootstrap } from '@nestjs/common';
import { DataSource, Raw, type EntityManager } from 'typeorm';

import { Message } from '#common/entities/message.entity.js';
import { MessageStatus } from '#common/enums/message-status.js';

import { MailProvider, type MailSendResult } from './mail-provider.js';
import {
  MESSAGES_BATCH_SIZE,
  MESSAGES_MAX_ATTEMPTS,
  MESSAGES_POLL_INTERVAL_MS,
  MESSAGES_RETRY_BASE_DELAY_SECONDS,
} from './messages.constants.js';

interface DispatchSummary {
  sent: number;
  retried: number;
  failed: number;
}

@Injectable()
export class MessagesDispatcher implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly logger = new Logger(MessagesDispatcher.name);
  private nextBatchTimer: NodeJS.Timeout | null = null;
  private runningBatch: Promise<void> | null = null;
  private isStopped = false;

  constructor(
    private readonly dataSource: DataSource,
    private readonly mailProvider: MailProvider,
  ) {}

  onApplicationBootstrap(): void {
    this.logger.log(`Polling every ${MESSAGES_POLL_INTERVAL_MS / 1000}s, batch size ${MESSAGES_BATCH_SIZE}`);
    this.runBatchAndScheduleNext();
  }

  async beforeApplicationShutdown(): Promise<void> {
    this.isStopped = true;

    if (this.nextBatchTimer) {
      clearTimeout(this.nextBatchTimer);
    }

    await this.runningBatch;
  }

  private runBatchAndScheduleNext(): void {
    this.runningBatch = this.dispatchPendingMessages()
      .then((summary) => {
        if (summary.sent + summary.retried + summary.failed > 0) {
          this.logger.log(`Sent ${summary.sent}, retried ${summary.retried}, failed ${summary.failed}`);
        }
      })
      .catch((error: unknown) => {
        this.logger.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
      })
      .finally(() => {
        this.runningBatch = null;

        if (!this.isStopped) {
          this.nextBatchTimer = setTimeout(() => this.runBatchAndScheduleNext(), MESSAGES_POLL_INTERVAL_MS);
        }
      });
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
        const sendOutcome = await MessagesDispatcher.recordSendResult(manager, message, sendResult);

        summary[sendOutcome] += 1;
      }

      return summary;
    });
  }

  private async trySendMessage(message: Message): Promise<MailSendResult> {
    try {
      return await this.mailProvider.sendMail(message);
    } catch (error) {
      return { ok: false, permanent: false, error: error instanceof Error ? error.message : String(error) };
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
        { status: MessageStatus.Sent, attempts: () => 'attempts + 1', sentAt: () => 'now()', lastError: null },
      );

      return 'sent';
    }

    const attemptNumber = message.attempts + 1;

    if (sendResult.permanent || attemptNumber >= MESSAGES_MAX_ATTEMPTS) {
      await manager.update(
        Message,
        { id: message.id },
        { status: MessageStatus.Failed, attempts: () => 'attempts + 1', lastError: sendResult.error },
      );

      return 'failed';
    }

    const delaySeconds = MESSAGES_RETRY_BASE_DELAY_SECONDS * 2 ** (attemptNumber - 1);

    await manager
      .createQueryBuilder()
      .update(Message)
      .set({
        attempts: () => 'attempts + 1',
        lastError: sendResult.error,
        nextAttemptAt: () => 'now() + make_interval(secs => :delaySeconds)',
      })
      .where({ id: message.id })
      .setParameter('delaySeconds', delaySeconds)
      .execute();

    return 'retried';
  }
}
