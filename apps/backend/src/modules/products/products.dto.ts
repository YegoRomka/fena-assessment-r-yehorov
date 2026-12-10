import { ApiProperty, ApiPropertyOptional, PickType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

import { Product } from '#common/entities/product.entity.js';

const MAX_PRODUCT_PAGE_SIZE = 100;

export class ProductPageQuery {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: MAX_PRODUCT_PAGE_SIZE, default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PRODUCT_PAGE_SIZE)
  limit: number = 20;
}

export class ProductPageItem extends PickType(Product, ['id', 'name'] as const) {}

export class ProductPage {
  @ApiProperty({ type: () => [ProductPageItem] })
  items!: ProductPageItem[];

  @ApiProperty({ description: 'Total number of products' })
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;
}
