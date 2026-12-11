import { Injectable, Logger } from '@nestjs/common';
import { RefundStatus } from '@orders/shared';
import { DataSource } from 'typeorm';

import { Order } from '#common/entities/order.entity.js';
import { Refund } from '#common/entities/refund.entity.js';
import { PollingJob } from '#common/jobs/polling-job.js';
import { RefundsService } from '#modules/payments/refunds/refunds.service.js';

import {
  REFUND_RECONCILIATION_BATCH_SIZE,
  REFUND_RECONCILIATION_LEASE_SECONDS,
  REFUND_RECONCILIATION_POLL_INTERVAL_MS,
} from './refund-reconciliation.constants.js';
import type { LeasedRefundRow } from './refund-reconciliation.types.js';

@Injectable()
export class RefundReconciliationJob extends PollingJob {
  protected readonly logger = new Logger(RefundReconciliationJob.name);
  protected readonly pollIntervalMs = REFUND_RECONCILIATION_POLL_INTERVAL_MS;

  constructor(
    private readonly dataSource: DataSource,
    private readonly refundsService: RefundsService,
  ) {
    super();
  }

  protected async runBatch(): Promise<void> {
    await this.reconcileDueRefunds();
  }

  async reconcileDueRefunds(): Promise<void> {
    const refundIds = await this.leaseDueRefunds();

    for (const refundId of refundIds) {
      try {
        await this.refundsService.reconcileRefund(refundId);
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
      .andWhere('r.nextAttemptAt <= now()')
      .orderBy('r.nextAttemptAt', 'ASC')
      .limit(REFUND_RECONCILIATION_BATCH_SIZE)
      .setLock('pessimistic_write', undefined, ['o'])
      .setOnLocked('skip_locked');
    const updateResult = await this.dataSource
      .createQueryBuilder()
      .update(Refund)
      .set({ nextAttemptAt: () => 'now() + make_interval(secs => :leaseSeconds)' })
      .where(`id IN (${dueRefundsQuery.getQuery()})`)
      .andWhere('status = :pendingStatus')
      .setParameters({ pendingStatus: RefundStatus.Pending, leaseSeconds: REFUND_RECONCILIATION_LEASE_SECONDS })
      .returning(['id'])
      .updateEntity(false)
      .execute();

    return (updateResult.raw as LeasedRefundRow[]).map((row) => row.id);
  }
}
