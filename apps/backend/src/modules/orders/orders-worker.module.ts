import { Module } from '@nestjs/common';

import { OrderExpiryJob } from './jobs/order-expiry.job.js';

@Module({
  providers: [OrderExpiryJob],
})
export class OrdersWorkerModule {}
