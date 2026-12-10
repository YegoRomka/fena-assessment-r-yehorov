import { ApiProperty } from '@nestjs/swagger';
import { OrderStatus } from '@orders/shared';
import { Column, CreateDateColumn, Entity, OneToMany, PrimaryGeneratedColumn, type Relation } from 'typeorm';

import { COUPON_CODE_LENGTH } from '#common/constants/coupon-code.js';
import { DELIVERY_COUNTRIES } from '#common/constants/delivery-countries.js';
import { ORDER_CURRENCIES } from '#common/constants/order-currencies.js';
import type { DeliveryCountry } from '#common/types/delivery-country.js';
import type { OrderCurrency } from '#common/types/order-currency.js';
import { trimEndTransformer } from '#db/transformers/trim-end.transformer.js';

import { OrderItem } from './order-item.entity.js';

@Entity('orders')
export class Order {
  @ApiProperty({ format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: 'C001' })
  @Column({ name: 'customer_id', type: 'text' })
  customerId!: string;

  @ApiProperty({ enum: OrderStatus, enumName: 'OrderStatus' })
  @Column({ type: 'smallint' })
  status!: OrderStatus;

  @ApiProperty({ enum: DELIVERY_COUNTRIES })
  @Column({ name: 'delivery_country', type: 'varchar', length: 10 })
  deliveryCountry!: DeliveryCountry;

  @ApiProperty({ enum: ORDER_CURRENCIES })
  @Column({ type: 'varchar', length: 10 })
  currency!: OrderCurrency;

  @ApiProperty({ type: String, nullable: true })
  @Column({
    name: 'coupon_code',
    type: 'char',
    length: COUPON_CODE_LENGTH,
    nullable: true,
    transformer: trimEndTransformer,
  })
  couponCode!: string | null;

  @ApiProperty({
    type: String,
    example: 'furniture',
    nullable: true,
    description: 'Product category; NULL means all products',
  })
  @Column({ name: 'coupon_category', type: 'text', nullable: true })
  couponCategory!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  @Column({ name: 'coupon_discount_percentage', type: 'int', nullable: true })
  couponDiscountPercentage!: number | null;

  @ApiProperty({ example: 20 })
  @Column({ name: 'vat_rate_percentage', type: 'int' })
  vatRatePercentage!: number;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ApiProperty()
  @Column({ name: 'updated_at', type: 'timestamptz', default: () => 'now()' })
  updatedAt!: Date;

  @ApiProperty({ type: () => [OrderItem] })
  @OneToMany(() => OrderItem, (item) => item.order)
  items!: Relation<OrderItem[]>;
}
