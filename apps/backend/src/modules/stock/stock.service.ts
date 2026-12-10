import { ErrorCode } from '@orders/shared';
import type { EntityManager } from 'typeorm';

import { Product } from '#common/entities/product.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import type { OrderCurrency } from '#common/types/order-currency.js';
import type { ProductCategory } from '#common/types/product-category.js';
import { parseBigint } from '#db/transformers/bigint.transformer.js';

export interface StockReservationLine {
  productId: string;
  quantity: number;
}

export interface ProductSnapshot {
  productId: string;
  name: string;
  category: ProductCategory;
  priceMinor: number;
}

interface ReservedProductRow {
  id: string;
  name: string;
  category: ProductCategory;
  price_minor: string;
}

type PriceColumn = 'gbp_minor' | 'eur_minor';

const PRICE_COLUMN_BY_CURRENCY: Record<OrderCurrency, PriceColumn> = { GBP: 'gbp_minor', EUR: 'eur_minor' };

export class StockService {
  static async replaceStockReservation(
    manager: EntityManager,
    currency: OrderCurrency,
    currentLines: StockReservationLine[],
    nextLines: StockReservationLine[],
  ): Promise<Map<string, ProductSnapshot>> {
    const reservedQuantityByProduct = new Map(currentLines.map((line) => [line.productId, line.quantity]));
    const requestedQuantityByProduct = new Map(nextLines.map((line) => [line.productId, line.quantity]));
    const productIds = [...new Set([...reservedQuantityByProduct.keys(), ...requestedQuantityByProduct.keys()])].sort();
    const priceColumn = PRICE_COLUMN_BY_CURRENCY[currency];
    const productSnapshots = new Map<string, ProductSnapshot>();

    for (const productId of productIds) {
      const reservedQuantity = reservedQuantityByProduct.get(productId) ?? 0;
      const requestedQuantity = requestedQuantityByProduct.get(productId);

      if (requestedQuantity === undefined) {
        await StockService.increaseProductStock(manager, productId, reservedQuantity);
        continue;
      }

      const quantityDelta = requestedQuantity - reservedQuantity;
      const updateResult = await manager
        .createQueryBuilder()
        .update(Product)
        .set({ inStock: () => 'in_stock - :quantityDelta' })
        .where({ id: productId })
        .andWhere(`${priceColumn} IS NOT NULL`)
        .andWhere('(:quantityDelta <= 0 OR in_stock >= :quantityDelta OR allow_selling_when_out_of_stock)')
        .setParameter('quantityDelta', quantityDelta)
        .returning(`id, name, category, ${priceColumn} AS price_minor`)
        .updateEntity(false)
        .execute();
      const [reservedProduct] = updateResult.raw as ReservedProductRow[];

      if (!reservedProduct) {
        throw await StockService.getStockReservationError(manager, productId, priceColumn);
      }

      productSnapshots.set(productId, {
        productId,
        name: reservedProduct.name,
        category: reservedProduct.category,
        priceMinor: parseBigint(reservedProduct.price_minor),
      });
    }

    return productSnapshots;
  }

  static async releaseReservedStock(manager: EntityManager, lines: StockReservationLine[]): Promise<void> {
    for (const line of [...lines].sort((a, b) => (a.productId < b.productId ? -1 : 1))) {
      await StockService.increaseProductStock(manager, line.productId, line.quantity);
    }
  }

  private static async increaseProductStock(
    manager: EntityManager,
    productId: string,
    quantity: number,
  ): Promise<void> {
    await manager.increment(Product, { id: productId }, 'inStock', quantity);
  }

  private static async getStockReservationError(
    manager: EntityManager,
    productId: string,
    priceColumn: PriceColumn,
  ): Promise<DomainError> {
    const product = await manager.findOneBy(Product, { id: productId });

    if (!product) {
      return new DomainError(ErrorCode.ProductNotFound, `Product ${productId} not found`, { productId });
    }

    const productPrice = priceColumn === 'gbp_minor' ? product.gbpMinor : product.eurMinor;

    if (productPrice === null) {
      return new DomainError(
        ErrorCode.ProductPriceUnavailable,
        `Product ${productId} has no price in the order currency`,
        { productId },
      );
    }

    return new DomainError(ErrorCode.InsufficientStock, `Not enough stock for product ${productId}`, { productId });
  }
}
