import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { DELIVERY_COUNTRIES } from '#common/constants/delivery-countries.js';
import { ORDER_CURRENCIES } from '#common/constants/order-currencies.js';
import type { DeliveryCountry } from '#common/types/delivery-country.js';
import type { OrderCurrency } from '#common/types/order-currency.js';

const MAX_PRODUCT_LIST_LIMIT = 100;
const MAX_CATEGORY_FILTERS = 50;
const MAX_SEARCH_LENGTH = 100;

export class ProductCatalogueQuery {
  @ApiPropertyOptional({
    enum: DELIVERY_COUNTRIES,
    description: 'Guest only, required for a guest: delivery country for VAT. A customer has their own country',
  })
  @IsOptional()
  @IsIn(DELIVERY_COUNTRIES)
  country?: DeliveryCountry;

  @ApiPropertyOptional({
    enum: ORDER_CURRENCIES,
    description: 'Guest only: show prices in this currency; all currencies when omitted. A customer has their own',
  })
  @IsOptional()
  @IsIn(ORDER_CURRENCIES)
  currency?: OrderCurrency;
}

export class ProductListQuery extends ProductCatalogueQuery {
  @ApiPropertyOptional({ minimum: 0, default: 0, description: 'Number of matching products to skip' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  skip: number = 0;

  @ApiPropertyOptional({ minimum: 1, maximum: MAX_PRODUCT_LIST_LIMIT, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PRODUCT_LIST_LIMIT)
  limit: number = 20;

  @ApiPropertyOptional({
    type: [String],
    description: 'Categories to include; repeat the parameter for several. All categories when omitted',
    example: ['furniture', 'electronics'],
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (Array.isArray(value) ? (value as unknown[]) : [value]))
  @IsArray()
  @ArrayMaxSize(MAX_CATEGORY_FILTERS)
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  category?: string[];

  @ApiPropertyOptional({
    maxLength: MAX_SEARCH_LENGTH,
    description: 'Words to find in the product name; every word must match a part of the name, case ignored',
    example: 'oak tab',
  })
  @IsOptional()
  @IsString()
  @MaxLength(MAX_SEARCH_LENGTH)
  search?: string;
}

export class ProductPrice {
  @ApiProperty({ enum: ORDER_CURRENCIES })
  currency!: OrderCurrency;

  @ApiProperty({ description: 'Unit price in minor units, excluding VAT', example: 45000 })
  priceMinor!: number;

  @ApiProperty({ description: 'Unit price in minor units, including VAT of the country', example: 54000 })
  priceWithVatMinor!: number;
}

export class ProductView {
  @ApiProperty({ example: 'P001' })
  id!: string;

  @ApiProperty({ example: 'Oak Dining Table' })
  name!: string;

  @ApiProperty({ example: 'Solid oak table for six' })
  shortDescription!: string;

  @ApiProperty({ example: 'furniture', description: 'Product category; values come from the products' })
  category!: string;

  @ApiProperty({ description: 'Whether the product can be ordered now: in stock, or selling out of stock is allowed' })
  available!: boolean;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 12,
    description: 'Units that can be ordered now; null when selling out of stock is allowed (no limit)',
  })
  availableQuantity!: number | null;

  @ApiProperty({
    type: () => [ProductPrice],
    description: "Prices in the customer's currency, or in the currencies a guest asked for; never empty",
  })
  prices!: ProductPrice[];
}

export class ProductList {
  @ApiProperty({ type: () => [ProductView] })
  items!: ProductView[];

  @ApiProperty({ description: 'Total number of products that match the filters' })
  total!: number;

  @ApiProperty()
  skip!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty({ enum: DELIVERY_COUNTRIES, description: 'Country whose VAT is included in the prices' })
  country!: DeliveryCountry;

  @ApiProperty({ example: 20 })
  vatRatePercentage!: number;
}
