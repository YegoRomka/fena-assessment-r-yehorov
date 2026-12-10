import { Module } from '@nestjs/common';

import { CustomersModule } from '#modules/customers/customers.module.js';
import { PaymentProvidersModule } from '#modules/payments/providers/payment-providers.module.js';

import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [CustomersModule, PaymentProvidersModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
