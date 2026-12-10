import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ErrorCode } from '@orders/shared';
import { Repository } from 'typeorm';

import { Product } from '#common/entities/product.entity.js';
import { DomainError } from '#common/errors/domain-error.js';

import type { ProductPage } from './products.dto.js';

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) private readonly productRepository: Repository<Product>) {}

  async getProductListPage(page: number, limit: number): Promise<ProductPage> {
    const [items, total] = await this.productRepository.findAndCount({
      select: { id: true, name: true },
      order: { id: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { items, total, page, limit };
  }

  async getProductById(productId: string): Promise<Product> {
    const product = await this.productRepository.findOneBy({ id: productId });

    if (!product) {
      throw new DomainError(ErrorCode.ProductNotFound, `Product ${productId} not found`);
    }

    return product;
  }
}
