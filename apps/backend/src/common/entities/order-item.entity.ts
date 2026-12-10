import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn, type Relation } from 'typeorm';

import { PRODUCT_CATEGORIES } from '#common/constants/product-categories.js';
import type { ProductCategory } from '#common/types/product-category.js';
import { bigintTransformer } from '#db/transformers/bigint.transformer.js';

import { Order } from './order.entity.js';

@Entity('order_items')
export class OrderItem {
  @ApiProperty({ format: 'uuid' })
  @PrimaryColumn({ name: 'order_id', type: 'uuid' })
  orderId!: string;

  @ApiProperty({ example: 'P001' })
  @PrimaryColumn({ name: 'product_id', type: 'text' })
  productId!: string;

  @ApiProperty({ description: 'Product name at the time of ordering' })
  @Column({ type: 'text' })
  name!: string;

  @ApiProperty({ enum: PRODUCT_CATEGORIES, description: 'Product category at the time of ordering' })
  @Column({ type: 'varchar', length: 20 })
  category!: ProductCategory;

  @ApiProperty({ example: 2 })
  @Column({ type: 'int' })
  quantity!: number;

  @ApiProperty({ description: 'Unit price in minor units, excluding VAT, at the time of ordering', example: 45000 })
  @Column({ name: 'price_minor', type: 'bigint', transformer: bigintTransformer })
  priceMinor!: number;

  @ApiHideProperty()
  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order!: Relation<Order>;
}
