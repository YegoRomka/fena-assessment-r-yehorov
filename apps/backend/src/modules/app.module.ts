import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { getDataSourceOptions } from '#db/data-source.js';

import { CouponsModule } from './coupons/coupons.module.js';
import { HealthModule } from './health/health.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { ProductsModule } from './products/products.module.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({ useFactory: () => getDataSourceOptions() }),
    HealthModule,
    ProductsModule,
    CouponsModule,
    OrdersModule,
  ],
})
export class AppModule {}
