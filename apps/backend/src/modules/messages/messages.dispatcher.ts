import { Injectable, Logger, type BeforeApplicationShutdown, type OnApplicationBootstrap } from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import { MessageStatus } from '#common/enums/message-status.js';
import { queryRows } from '#db/query.js';

import { MailProvider, type OutgoingMail, type SendResult } from './mail-provider.js';
import {
  MESSAGES_BATCH_SIZE,
  MESSAGES_MAX_ATTEMPTS,
  MESSAGES_POLL_INTERVAL_MS,
  MESSAGES_RETRY_BASE_DELAY_SECONDS,
} from './messages.constants.js';

interface DueMessage extends OutgoingMail {
  attempts: number;
}

interface BatchSummary {
  sent: number;
  retried: number;
  failed: number;
}

@Injectable()
export class MessagesDispatcher implements OnApplicationBootstrap, BeforeApplicationShutdown {
  private readonly logger = new Logger(MessagesDispatcher.name);
  private timer: NodeJS.Timeout | null = null;
  private running: Promise<void> | null = null;
  private stopped = false;

  constructor(
    private readonly dataSource: DataSource,
    private readonly mail: MailProvider,
  ) {}

  onApplicationBootstrap(): void {
    this.logger.log(`Polling every ${MESSAGES_POLL_INTERVAL_MS / 1000}s, batch size ${MESSAGES_BATCH_SIZE}`);
    this.tick();
  }

  async beforeApplicationShutdown(): Promise<void> {
    this.stopped = true;
    if (this.timer) {
      clearTimeout(this.timer);
    }

    await this.running;
  }

  private tick(): void {
    this.running = this.dispatchBatch()
      .then((summary) => {
        if (summary.sent + summary.retried + summary.failed > 0) {
          this.logger.log(`Sent ${summary.sent}, retried ${summary.retried}, failed ${summary.failed}`);
        }
      })
      .catch((error: unknown) => {
        this.logger.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
      })
      .finally(() => {
        this.running = null;
        if (!this.stopped) {
          this.timer = setTimeout(() => this.tick(), MESSAGES_POLL_INTERVAL_MS);
        }
      });
  }

  async dispatchBatch(): Promise<BatchSummary> {
    return this.dataSource.transaction(async (manager) => {
      const messages = await queryRows<DueMessage>(
        manager,
        `SELECT id, recipient, subject, body, attempts FROM messages
         WHERE status = $1 AND next_attempt_at <= now()
         ORDER BY next_attempt_at
         LIMIT $2
         FOR UPDATE SKIP LOCKED`,
        [MessageStatus.Pending, MESSAGES_BATCH_SIZE],
      );
      const summary: BatchSummary = { sent: 0, retried: 0, failed: 0 };

      for (const message of messages) {
        const result = await this.send(message);
        const outcome = await this.record(manager, message, result);

        summary[outcome] += 1;
      }

      return summary;
    });
  }

  private async send(message: DueMessage): Promise<SendResult> {
    try {
      return await this.mail.send(message);
    } catch (error) {
      return { ok: false, permanent: false, error: error instanceof Error ? error.message : String(error) };
    }
  }

  private async record(manager: EntityManager, message: DueMessage, result: SendResult): Promise<keyof BatchSummary> {
    if (result.ok) {
      await queryRows(
        manager,
        `UPDATE messages SET status = $2, attempts = attempts + 1, sent_at = now(), last_error = NULL WHERE id = $1`,
        [message.id, MessageStatus.Sent],
      );

      return 'sent';
    }

    const attempts = message.attempts + 1;
    if (result.permanent || attempts >= MESSAGES_MAX_ATTEMPTS) {
      await queryRows(
        manager,
        `UPDATE messages SET status = $2, attempts = attempts + 1, last_error = $3 WHERE id = $1`,
        [message.id, MessageStatus.Failed, result.error],
      );

      return 'failed';
    }

    const delaySeconds = MESSAGES_RETRY_BASE_DELAY_SECONDS * 2 ** (attempts - 1);

    await queryRows(
      manager,
      `UPDATE messages
       SET attempts = attempts + 1, last_error = $2, next_attempt_at = now() + make_interval(secs => $3)
       WHERE id = $1`,
      [message.id, result.error, delaySeconds],
    );

    return 'retried';
  }
}
