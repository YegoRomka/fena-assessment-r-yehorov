import { Injectable, Logger } from '@nestjs/common';
import { RefundStatus } from '@orders/shared';
import { DataSource } from 'typeorm';

import { Order } from '#common/entities/order.entity.js';
import { Refund } from '#common/entities/refund.entity.js';
import { PollingJob } from '#common/jobs/polling-job.js';
import { RefundsService } from '#modules/payments/refunds.service.js';

import {
  REFUND_SENDING_BATCH_SIZE,
  REFUND_SENDING_LEASE_SECONDS,
  REFUND_SENDING_POLL_INTERVAL_MS,
} from './refund-sending.constants.js';

interface LeasedRefundRow {
  id: string;
}

@Injectable()
export class RefundSendingJob extends PollingJob {
  protected readonly logger = new Logger(RefundSendingJob.name);
  protected readonly pollIntervalMs = REFUND_SENDING_POLL_INTERVAL_MS;

  constructor(
    private readonly dataSource: DataSource,
    private readonly refundsService: RefundsService,
  ) {
    super();
  }

  protected async runBatch(): Promise<void> {
    const refundIds = await this.leaseDueRefunds();

    for (const refundId of refundIds) {
      try {
        await this.refundsService.sendRefundToProvider(refundId);
      } catch (error) {
        this.logger.error(
          `Refund ${refundId}: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
        );
      }
    }

    if (refundIds.length > 0) {
      this.logger.log(`Processed ${refundIds.length} refunds`);
    }
  }

  async leaseDueRefunds(): Promise<string[]> {
    const dueRefundsQuery = this.dataSource
      .createQueryBuilder(Refund, 'r')
      .select('r.id')
      .innerJoin('r.payment', 'p')
      .innerJoin(Order, 'o', 'o.id = p.orderId')
      .where('r.status = :pendingStatus')
      .andWhere('r.providerRefundId IS NULL')
      .andWhere('r.nextAttemptAt <= now()')
      .orderBy('r.nextAttemptAt', 'ASC')
      .limit(REFUND_SENDING_BATCH_SIZE)
      .setLock('pessimistic_write', undefined, ['o'])
      .setOnLocked('skip_locked');
    const updateResult = await this.dataSource
      .createQueryBuilder()
      .update(Refund)
      .set({ nextAttemptAt: () => 'now() + make_interval(secs => :leaseSeconds)' })
      .where(`id IN (${dueRefundsQuery.getQuery()})`)
      .andWhere('status = :pendingStatus')
      .andWhere('provider_refund_id IS NULL')
      .setParameters({ pendingStatus: RefundStatus.Pending, leaseSeconds: REFUND_SENDING_LEASE_SECONDS })
      .returning(['id'])
      .updateEntity(false)
      .execute();

    return (updateResult.raw as LeasedRefundRow[]).map((row) => row.id);
  }
}
