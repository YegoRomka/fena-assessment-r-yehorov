import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ErrorCode } from '@orders/shared';
import { Repository } from 'typeorm';

import { Product } from '#common/entities/product.entity.js';
import { DomainError } from '#common/errors/domain-error.js';

import type { ProductPage } from './products.dto.js';

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) private readonly products: Repository<Product>) {}

  async list(page: number, limit: number): Promise<ProductPage> {
    const [items, total] = await this.products.findAndCount({
      select: { id: true, name: true },
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { items, total, page, limit };
  }

  async get(id: string): Promise<Product> {
    const product = await this.products.findOneBy({ id });
    if (!product) {
      throw new DomainError(ErrorCode.ProductNotFound, `Product ${id} not found`);
    }

    return product;
  }
}
