import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { dataSourceOptions } from '#db/data-source.js';

import { MessagesWorkerModule } from './messages/messages-worker.module.js';

@Module({
  imports: [TypeOrmModule.forRootAsync({ useFactory: () => dataSourceOptions() }), MessagesWorkerModule],
})
export class WorkerModule {}
