import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, PrimaryColumn } from 'typeorm';

import { PRODUCT_CATEGORIES } from '#common/constants/product-categories.js';
import type { ProductCategory } from '#common/types/product-category.js';

@Entity('coupons')
export class Coupon {
  @ApiProperty({ example: 'C001' })
  @PrimaryColumn({ name: 'customer_id', type: 'text' })
  customerId!: string;

  @ApiProperty({ example: 'ALLITEMS10' })
  @PrimaryColumn({ type: 'char', length: 10 })
  code!: string;

  @ApiProperty({ description: 'Read as "already used"' })
  @Column({ type: 'boolean', default: false })
  expired!: boolean;

  @ApiProperty({ example: 10 })
  @Column({ name: 'discount_percentage', type: 'int' })
  discountPercentage!: number;

  @ApiProperty({ enum: PRODUCT_CATEGORIES, nullable: true, description: 'NULL means all products' })
  @Column({ type: 'varchar', length: 20, nullable: true })
  category!: ProductCategory | null;
}
