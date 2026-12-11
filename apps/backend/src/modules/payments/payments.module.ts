import { Module } from '@nestjs/common';

import { CustomersModule } from '#modules/customers/customers.module.js';

import { PaymentEventsService } from './events/payment-events.service.js';
import { PaymentWebhooksController } from './events/payment-webhooks.controller.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { PaymentProvidersModule } from './providers/payment-providers.module.js';
import { RefundsController } from './refunds/refunds.controller.js';
import { RefundsService } from './refunds/refunds.service.js';

@Module({
  imports: [PaymentProvidersModule, CustomersModule],
  controllers: [PaymentsController, RefundsController, PaymentWebhooksController],
  providers: [PaymentsService, PaymentEventsService, RefundsService],
})
export class PaymentsModule {}
