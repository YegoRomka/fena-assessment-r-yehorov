import { Module } from '@nestjs/common';

import { CustomersModule } from '#modules/customers/customers.module.js';

import { DevCustomersController } from './dev-customers.controller.js';

@Module({
  imports: [CustomersModule],
  controllers: [DevCustomersController],
})
export class DevModule {}
