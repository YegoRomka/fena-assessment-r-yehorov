import { Module, type DynamicModule, type Type } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import type { PollingJob } from '#common/jobs/polling-job.js';
import type { WorkerJob } from '#config/worker.js';
import { getDataSourceOptions } from '#db/data-source.js';

import { MessageSendingJob } from './messages/jobs/message-sending.job.js';
import { MessagesWorkerModule } from './messages/messages-worker.module.js';
import { OrderExpiryJob } from './orders/expiry/jobs/order-expiry.job.js';
import { PaymentReconciliationJob } from './payments/jobs/payment-reconciliation.job.js';
import { PaymentsWorkerModule } from './payments/payments-worker.module.js';
import { RefundReconciliationJob } from './payments/refunds/jobs/refund-reconciliation.job.js';

interface WorkerJobDefinition {
  job: Type<PollingJob>;
  dependencies: Type[];
}

const WORKER_JOB_DEFINITIONS: Record<WorkerJob, WorkerJobDefinition> = {
  messages: { job: MessageSendingJob, dependencies: [MessagesWorkerModule] },
  'order-expiry': { job: OrderExpiryJob, dependencies: [] },
  'payment-reconciliation': { job: PaymentReconciliationJob, dependencies: [PaymentsWorkerModule] },
  'refund-reconciliation': { job: RefundReconciliationJob, dependencies: [PaymentsWorkerModule] },
};

@Module({})
export class WorkerModule {
  static forJobs(jobs: WorkerJob[]): DynamicModule {
    const definitions = jobs.map((job) => WORKER_JOB_DEFINITIONS[job]);

    return {
      module: WorkerModule,
      imports: [
        TypeOrmModule.forRootAsync({ useFactory: () => getDataSourceOptions() }),
        ...new Set(definitions.flatMap((definition) => definition.dependencies)),
      ],
      providers: definitions.map((definition) => definition.job),
    };
  }
}
