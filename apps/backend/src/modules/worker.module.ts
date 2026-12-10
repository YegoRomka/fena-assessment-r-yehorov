import { Module, type DynamicModule, type Type } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import type { WorkerJob } from '#config/worker.js';
import { getDataSourceOptions } from '#db/data-source.js';

import { MessagesWorkerModule } from './messages/messages-worker.module.js';
import { OrdersWorkerModule } from './orders/orders-worker.module.js';
import { PaymentsWorkerModule } from './payments/payments-worker.module.js';

const MODULE_BY_WORKER_JOB: Record<WorkerJob, Type> = {
  messages: MessagesWorkerModule,
  'order-expiry': OrdersWorkerModule,
  'refund-sending': PaymentsWorkerModule,
};

@Module({})
export class WorkerModule {
  static forJobs(jobs: WorkerJob[]): DynamicModule {
    return {
      module: WorkerModule,
      imports: [
        TypeOrmModule.forRootAsync({ useFactory: () => getDataSourceOptions() }),
        ...jobs.map((job) => MODULE_BY_WORKER_JOB[job]),
      ],
    };
  }
}
