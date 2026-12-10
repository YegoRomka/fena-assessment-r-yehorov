import { Module } from '@nestjs/common';

import { RefundSendingJob } from './jobs/refund-sending.job.js';
import { PaymentProvidersModule } from './providers/payment-providers.module.js';
import { RefundsService } from './refunds.service.js';

@Module({
  imports: [PaymentProvidersModule],
  providers: [RefundsService, RefundSendingJob],
})
export class PaymentsWorkerModule {}
