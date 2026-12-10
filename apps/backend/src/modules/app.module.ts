import { Module, type DynamicModule } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { getApiConfig } from '#config/api.js';
import { getDataSourceOptions } from '#db/data-source.js';

import { CouponsModule } from './coupons/coupons.module.js';
import { CustomersModule } from './customers/customers.module.js';
import { DevModule } from './dev/dev.module.js';
import { HealthModule } from './health/health.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { ProductsModule } from './products/products.module.js';

@Module({})
export class AppModule {
  static forRoot(): DynamicModule {
    return {
      module: AppModule,
      imports: [
        TypeOrmModule.forRootAsync({ useFactory: () => getDataSourceOptions() }),
        HealthModule,
        CustomersModule,
        ProductsModule,
        CouponsModule,
        OrdersModule,
        PaymentsModule,
        ...(getApiConfig().devEndpointsEnabled ? [DevModule] : []),
      ],
    };
  }
}
