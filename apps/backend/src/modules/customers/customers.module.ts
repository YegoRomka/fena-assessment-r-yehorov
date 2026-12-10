import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Customer } from '#common/entities/customer.entity.js';

import { CustomersController } from './customers.controller.js';
import { CustomerByEmailPipe } from './customer-by-email.pipe.js';
import { CustomersService } from './customers.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Customer])],
  controllers: [CustomersController],
  providers: [CustomersService, CustomerByEmailPipe],
  exports: [CustomersService, CustomerByEmailPipe],
})
export class CustomersModule {}
