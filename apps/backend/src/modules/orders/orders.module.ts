import { Module } from '@nestjs/common';

import { CouponsModule } from '#modules/coupons/coupons.module.js';
import { CustomersModule } from '#modules/customers/customers.module.js';
import { MessagesModule } from '#modules/messages/messages.module.js';
import { StockModule } from '#modules/stock/stock.module.js';

import { OrdersController } from './orders.controller.js';
import { OrdersService } from './orders.service.js';

@Module({
  imports: [CustomersModule, CouponsModule, StockModule, MessagesModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
