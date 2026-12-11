import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

import { PollingJob } from '#common/jobs/polling-job.js';
import { OrderExpiryService } from '#modules/orders/expiry/order-expiry.service.js';

import { ORDER_EXPIRY_POLL_INTERVAL_MS } from './order-expiry.constants.js';

@Injectable()
export class OrderExpiryJob extends PollingJob {
  protected readonly logger = new Logger(OrderExpiryJob.name);
  protected readonly pollIntervalMs = ORDER_EXPIRY_POLL_INTERVAL_MS;

  constructor(private readonly dataSource: DataSource) {
    super();
  }

  protected async runBatch(): Promise<void> {
    await this.expireDueOrders();
  }

  async expireDueOrders(): Promise<number> {
    const expiredOrderCount = await this.dataSource.transaction((manager) =>
      OrderExpiryService.expireDueOrders(manager),
    );

    if (expiredOrderCount > 0) {
      this.logger.log(`Expired ${expiredOrderCount} orders`);
    }

    return expiredOrderCount;
  }
}
