import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { COUNTRY_CURRENCY, ErrorCode } from '@orders/shared';
import { Brackets, Repository, type SelectQueryBuilder } from 'typeorm';

import { ORDER_CURRENCIES } from '#common/constants/order-currencies.js';
import type { Customer } from '#common/entities/customer.entity.js';
import { Product } from '#common/entities/product.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import { calculateAvailableQuantity } from '#common/helpers/available-quantity.js';
import { calculatePriceWithVatMinor } from '#common/helpers/money.js';
import { getCurrentVatRate } from '#common/helpers/vat-rate.js';
import type { DeliveryCountry } from '#common/types/delivery-country.js';
import type { OrderCurrency } from '#common/types/order-currency.js';

import type { ProductCatalogueQuery, ProductList, ProductListQuery, ProductView } from './products.dto.js';

const PRICE_FIELD_BY_CURRENCY: Record<OrderCurrency, 'gbpMinor' | 'eurMinor'> = { GBP: 'gbpMinor', EUR: 'eurMinor' };
const MAX_SEARCH_TOKENS = 10;

interface CatalogueContext {
  country: DeliveryCountry;
  primaryCurrency: OrderCurrency;
  currencies: OrderCurrency[];
  vatRatePercentage: number;
}

interface CategoryRow {
  category: string;
}

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) private readonly productRepository: Repository<Product>) {}

  async getProductList(customer: Customer | null, query: ProductListQuery): Promise<ProductList> {
    const context = await this.getCatalogueContext(customer, query);
    const productQuery = this.getVisibleProductsQuery(context.currencies)
      .orderBy(`p.${PRICE_FIELD_BY_CURRENCY[context.primaryCurrency]} IS NULL`, 'ASC')
      .addOrderBy('p.name', 'ASC')
      .addOrderBy('p.id', 'ASC');

    if (query.category?.length) {
      productQuery.andWhere('p.category IN (:...categories)', { categories: query.category });
    }

    ProductsService.toSearchTokens(query.search).forEach((token, index) => {
      productQuery.andWhere(`p.name ILIKE :token${index} ESCAPE '\\'`, {
        [`token${index}`]: `%${ProductsService.escapeLikePattern(token)}%`,
      });
    });

    const [products, total] = await productQuery.skip(query.skip).take(query.limit).getManyAndCount();

    return {
      items: products.map((product) => ProductsService.toProductView(product, context)),
      total,
      skip: query.skip,
      limit: query.limit,
      country: context.country,
      vatRatePercentage: context.vatRatePercentage,
    };
  }

  async getCategoryList(customer: Customer | null, query: ProductCatalogueQuery): Promise<string[]> {
    const context = await this.getCatalogueContext(customer, query);
    const rows = await this.getVisibleProductsQuery(context.currencies)
      .select('p.category', 'category')
      .distinct(true)
      .orderBy('p.category', 'ASC')
      .getRawMany<CategoryRow>();

    return rows.map((row) => row.category);
  }

  async getProductView(
    customer: Customer | null,
    query: ProductCatalogueQuery,
    productId: string,
  ): Promise<ProductView> {
    const context = await this.getCatalogueContext(customer, query);
    const product = await this.getVisibleProductsQuery(context.currencies)
      .andWhere('p.id = :productId', { productId })
      .getOne();

    if (!product) {
      throw new DomainError(ErrorCode.ProductNotFound, `Product ${productId} not found`);
    }

    return ProductsService.toProductView(product, context);
  }

  private async getCatalogueContext(
    customer: Customer | null,
    query: ProductCatalogueQuery,
  ): Promise<CatalogueContext> {
    const { country, primaryCurrency, currencies } = ProductsService.resolveCatalogueAudience(customer, query);

    return {
      country,
      primaryCurrency,
      currencies,
      vatRatePercentage: await getCurrentVatRate(this.productRepository.manager, country),
    };
  }

  private getVisibleProductsQuery(currencies: OrderCurrency[]): SelectQueryBuilder<Product> {
    return this.productRepository.createQueryBuilder('p').where(
      new Brackets((priced) => {
        currencies.forEach((currency) => priced.orWhere(`p.${PRICE_FIELD_BY_CURRENCY[currency]} IS NOT NULL`));
      }),
    );
  }

  private static resolveCatalogueAudience(
    customer: Customer | null,
    query: ProductCatalogueQuery,
  ): Pick<CatalogueContext, 'country' | 'primaryCurrency' | 'currencies'> {
    if (customer) {
      if (query.country !== undefined || query.currency !== undefined) {
        throw new DomainError(
          ErrorCode.ValidationFailed,
          'country and currency are for guests only; a customer has their own',
        );
      }

      return {
        country: customer.deliveryCountry,
        primaryCurrency: customer.orderCurrency,
        currencies: [customer.orderCurrency],
      };
    }

    if (query.country === undefined) {
      throw new DomainError(ErrorCode.ValidationFailed, 'country is required without the customer email header');
    }

    const primaryCurrency = query.currency ?? COUNTRY_CURRENCY[query.country];
    const currencies = query.currency
      ? [query.currency]
      : [primaryCurrency, ...ORDER_CURRENCIES.filter((currency) => currency !== primaryCurrency)];

    return { country: query.country, primaryCurrency, currencies };
  }

  private static toSearchTokens(search: string | undefined): string[] {
    const tokens = search?.trim().toLowerCase().split(/\s+/).filter(Boolean) ?? [];

    return [...new Set(tokens)].slice(0, MAX_SEARCH_TOKENS);
  }

  private static escapeLikePattern(value: string): string {
    return value.replace(/[\\%_]/g, (character) => `\\${character}`);
  }

  private static toProductView(product: Product, context: CatalogueContext): ProductView {
    return {
      id: product.id,
      name: product.name,
      shortDescription: product.shortDescription,
      category: product.category,
      available: product.inStock > 0 || product.allowSellingWhenOutOfStock,
      availableQuantity: calculateAvailableQuantity(product),
      prices: context.currencies.flatMap((currency) => {
        const priceMinor = product[PRICE_FIELD_BY_CURRENCY[currency]];

        return priceMinor === null
          ? []
          : [
              {
                currency,
                priceMinor,
                priceWithVatMinor: calculatePriceWithVatMinor(priceMinor, context.vatRatePercentage),
              },
            ];
      }),
    };
  }
}
