import { Injectable } from '@nestjs/common';
import { ErrorCode } from '@orders/shared';
import type { EntityManager } from 'typeorm';

import { Product } from '#common/entities/product.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import type { OrderCurrency } from '#common/types/order-currency.js';
import type { ProductCategory } from '#common/types/product-category.js';
import { parseBigint } from '#db/bigint.transformer.js';
import { queryRows } from '#db/query.js';

export interface StockLine {
  productId: string;
  quantity: number;
}

export interface ProductSnapshot {
  productId: string;
  name: string;
  category: ProductCategory;
  priceMinor: number;
}

interface ReservedRow {
  id: string;
  name: string;
  category: ProductCategory;
  price_minor: string;
}

const PRICE_COLUMN: Record<OrderCurrency, 'gbp_minor' | 'eur_minor'> = { GBP: 'gbp_minor', EUR: 'eur_minor' };

@Injectable()
export class StockService {
  async replaceReservation(
    manager: EntityManager,
    currency: OrderCurrency,
    current: StockLine[],
    next: StockLine[],
  ): Promise<ProductSnapshot[]> {
    const currentQuantity = new Map(current.map((line) => [line.productId, line.quantity]));
    const nextQuantity = new Map(next.map((line) => [line.productId, line.quantity]));
    const productIds = [...new Set([...currentQuantity.keys(), ...nextQuantity.keys()])].sort();
    const priceColumn = PRICE_COLUMN[currency];
    const snapshots = new Map<string, ProductSnapshot>();

    for (const productId of productIds) {
      const reserved = currentQuantity.get(productId) ?? 0;
      const wanted = nextQuantity.get(productId);

      if (wanted === undefined) {
        await this.increase(manager, productId, reserved);
        continue;
      }

      const delta = wanted - reserved;
      const [row] = await queryRows<ReservedRow>(
        manager,
        `UPDATE products SET in_stock = in_stock - $2
         WHERE id = $1 AND ${priceColumn} IS NOT NULL
           AND ($2 <= 0 OR in_stock >= $2 OR allow_selling_when_out_of_stock)
         RETURNING id, name, category, ${priceColumn} AS price_minor`,
        [productId, delta],
      );

      if (!row) {
        throw await this.rejection(manager, productId, priceColumn);
      }

      snapshots.set(productId, {
        productId,
        name: row.name,
        category: row.category,
        priceMinor: parseBigint(row.price_minor),
      });
    }

    return next.map((line) => snapshots.get(line.productId)!);
  }

  async release(manager: EntityManager, lines: StockLine[]): Promise<void> {
    for (const line of [...lines].sort((a, b) => (a.productId < b.productId ? -1 : 1))) {
      await this.increase(manager, line.productId, line.quantity);
    }
  }

  private async increase(manager: EntityManager, productId: string, quantity: number): Promise<void> {
    await queryRows(manager, `UPDATE products SET in_stock = in_stock + $2 WHERE id = $1`, [productId, quantity]);
  }

  private async rejection(
    manager: EntityManager,
    productId: string,
    priceColumn: 'gbp_minor' | 'eur_minor',
  ): Promise<DomainError> {
    const product = await manager.findOneBy(Product, { id: productId });
    if (!product) {
      return new DomainError(ErrorCode.ProductNotFound, `Product ${productId} not found`, { productId });
    }

    const price = priceColumn === 'gbp_minor' ? product.gbpMinor : product.eurMinor;
    if (price === null) {
      return new DomainError(
        ErrorCode.ProductPriceUnavailable,
        `Product ${productId} has no price in the order currency`,
        { productId },
      );
    }

    return new DomainError(ErrorCode.InsufficientStock, `Not enough stock for product ${productId}`, { productId });
  }
}
