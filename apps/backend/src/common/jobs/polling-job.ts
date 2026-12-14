import type { BeforeApplicationShutdown, Logger, OnApplicationBootstrap } from '@nestjs/common';

import { MS_PER_SECOND } from '#common/constants/time.js';

export abstract class PollingJob implements OnApplicationBootstrap, BeforeApplicationShutdown {
  protected abstract readonly logger: Logger;
  protected abstract readonly pollIntervalMs: number;
  private nextBatchTimer: NodeJS.Timeout | null = null;
  private runningBatch: Promise<void> | null = null;
  protected isStopped = false;

  protected abstract runBatch(): Promise<void>;

  onApplicationBootstrap(): void {
    this.logger.log(`Polling every ${this.pollIntervalMs / MS_PER_SECOND}s`);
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
    this.runningBatch = this.runBatch()
      .catch((error: unknown) => {
        this.logger.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
      })
      .finally(() => {
        this.runningBatch = null;

        if (!this.isStopped) {
          this.nextBatchTimer = setTimeout(() => this.runBatchAndScheduleNext(), this.pollIntervalMs);
        }
      });
  }
}
