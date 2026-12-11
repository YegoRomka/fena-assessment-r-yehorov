import { Injectable, Logger } from '@nestjs/common';
import { PaymentStatus } from '@orders/shared';
import { DataSource } from 'typeorm';

import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { PollingJob } from '#common/jobs/polling-job.js';
import { PaymentsService } from '#modules/payments/payments.service.js';

import {
  PAYMENT_RECONCILIATION_BATCH_SIZE,
  PAYMENT_RECONCILIATION_LEASE_SECONDS,
  PAYMENT_RECONCILIATION_POLL_INTERVAL_MS,
} from './payment-reconciliation.constants.js';
import type { LeasedPaymentRow } from './payment-reconciliation.types.js';

@Injectable()
export class PaymentReconciliationJob extends PollingJob {
  protected readonly logger = new Logger(PaymentReconciliationJob.name);
  protected readonly pollIntervalMs = PAYMENT_RECONCILIATION_POLL_INTERVAL_MS;

  constructor(
    private readonly dataSource: DataSource,
    private readonly paymentsService: PaymentsService,
  ) {
    super();
  }

  protected async runBatch(): Promise<void> {
    await this.reconcileDuePayments();
  }

  async reconcileDuePayments(): Promise<void> {
    const paymentIds = await this.leaseDuePayments();

    for (const paymentId of paymentIds) {
      try {
        await this.paymentsService.reconcilePayment(paymentId);
      } catch (error) {
        this.logger.error(
          `Payment ${paymentId}: ${error instanceof Error ? (error.stack ?? error.message) : String(error)}`,
        );
      }
    }

    if (paymentIds.length > 0) {
      this.logger.log(`Checked ${paymentIds.length} payments`);
    }
  }

  async leaseDuePayments(): Promise<string[]> {
    const duePaymentsQuery = this.dataSource
      .createQueryBuilder(Payment, 'p')
      .select('p.id')
      .innerJoin(Order, 'o', 'o.id = p.orderId')
      .where('p.status = :pendingStatus')
      .andWhere('p.nextAttemptAt <= now()')
      .orderBy('p.nextAttemptAt', 'ASC')
      .limit(PAYMENT_RECONCILIATION_BATCH_SIZE)
      .setLock('pessimistic_write', undefined, ['o'])
      .setOnLocked('skip_locked');
    const updateResult = await this.dataSource
      .createQueryBuilder()
      .update(Payment)
      .set({ nextAttemptAt: () => 'now() + make_interval(secs => :leaseSeconds)' })
      .where(`id IN (${duePaymentsQuery.getQuery()})`)
      .andWhere('status = :pendingStatus')
      .setParameters({ pendingStatus: PaymentStatus.Pending, leaseSeconds: PAYMENT_RECONCILIATION_LEASE_SECONDS })
      .returning(['id'])
      .updateEntity(false)
      .execute();

    return (updateResult.raw as LeasedPaymentRow[]).map((row) => row.id);
  }
}
