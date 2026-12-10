import { Module } from '@nestjs/common';

import { CustomersModule } from '#modules/customers/customers.module.js';

import { PaymentEventsService } from './payment-events.service.js';
import { PaymentWebhooksController } from './payment-webhooks.controller.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { PaymentProvidersModule } from './providers/payment-providers.module.js';

@Module({
  imports: [PaymentProvidersModule, CustomersModule],
  controllers: [PaymentsController, PaymentWebhooksController],
  providers: [PaymentsService, PaymentEventsService],
})
export class PaymentsModule {}
