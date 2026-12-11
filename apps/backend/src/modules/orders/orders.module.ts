import { Module } from '@nestjs/common';

import { CustomersModule } from '#modules/customers/customers.module.js';
import { PaymentProvidersModule } from '#modules/payments/providers/payment-providers.module.js';

import { OrderMessagesController } from './messages/order-messages.controller.js';
import { OrderMessagesService } from './messages/order-messages.service.js';
import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [CustomersModule, PaymentProvidersModule],
  controllers: [OrdersController, OrderMessagesController],
  providers: [OrdersService, OrderMessagesService],
})
export class OrdersModule {}
