import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Customer } from '#common/entities/customer.entity.js';

import { CustomerByEmailPipe } from './customer-by-email.pipe.js';
import { CustomersController } from './customers.controller.js';
import { CustomersService } from './customers.service.js';
import { OptionalCustomerByEmailPipe } from './optional-customer-by-email.pipe.js';

@Module({
  imports: [TypeOrmModule.forFeature([Customer])],
  controllers: [CustomersController],
  providers: [CustomersService, CustomerByEmailPipe, OptionalCustomerByEmailPipe],
  exports: [CustomersService, CustomerByEmailPipe, OptionalCustomerByEmailPipe],
})
export class CustomersModule {}
