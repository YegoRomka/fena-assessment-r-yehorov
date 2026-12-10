import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, PrimaryColumn } from 'typeorm';

import { PRODUCT_CATEGORIES } from '#common/constants/product-categories.js';
import type { ProductCategory } from '#common/types/product-category.js';
import { bigintTransformer } from '#db/transformers/bigint.transformer.js';

@Entity('products')
export class Product {
  @ApiProperty({ example: 'P001' })
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @ApiProperty({ example: 'Oak Dining Table' })
  @Column({ type: 'text' })
  name!: string;

  @ApiProperty({ example: 'Solid oak table for six' })
  @Column({ name: 'short_description', type: 'text' })
  shortDescription!: string;

  @ApiProperty({ description: 'Units in stock; negative when sold beyond stock', example: 50 })
  @Column({ name: 'in_stock', type: 'int' })
  inStock!: number;

  @ApiProperty()
  @Column({ name: 'allow_selling_when_out_of_stock', type: 'boolean' })
  allowSellingWhenOutOfStock!: boolean;

  @ApiProperty({ enum: PRODUCT_CATEGORIES })
  @Column({ type: 'varchar', length: 20 })
  category!: ProductCategory;

  @ApiProperty({ type: Number, nullable: true, description: 'Price in GBP minor units, excluding VAT', example: 45000 })
  @Column({ name: 'gbp_minor', type: 'bigint', nullable: true, transformer: bigintTransformer })
  gbpMinor!: number | null;

  @ApiProperty({ type: Number, nullable: true, description: 'Price in EUR minor units, excluding VAT', example: 52000 })
  @Column({ name: 'eur_minor', type: 'bigint', nullable: true, transformer: bigintTransformer })
  eurMinor!: number | null;
}
