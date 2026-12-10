import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Product } from '#common/entities/product.entity.js';
import { CustomersModule } from '#modules/customers/customers.module.js';

import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Product]), CustomersModule],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
