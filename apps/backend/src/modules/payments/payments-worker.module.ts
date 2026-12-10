import { Module } from '@nestjs/common';

import { PaymentEventsService } from './payment-events.service.js';
import { PaymentsService } from './payments.service.js';
import { PaymentProvidersModule } from './providers/payment-providers.module.js';
import { RefundsService } from './refunds.service.js';

@Module({
  imports: [PaymentProvidersModule],
  providers: [PaymentsService, PaymentEventsService, RefundsService],
  exports: [PaymentsService, RefundsService],
})
export class PaymentsWorkerModule {}
