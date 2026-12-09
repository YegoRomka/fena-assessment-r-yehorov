import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, PrimaryColumn } from 'typeorm';

import { DELIVERY_COUNTRIES } from '#common/constants/delivery-countries.js';
import { ORDER_CURRENCIES } from '#common/constants/order-currencies.js';
import type { DeliveryCountry } from '#common/types/delivery-country.js';
import type { OrderCurrency } from '#common/types/order-currency.js';

@Entity('customers')
export class Customer {
  @ApiProperty({ example: 'C001' })
  @PrimaryColumn({ type: 'text' })
  id!: string;

  @ApiProperty({ example: 'Alice Green' })
  @Column({ type: 'text' })
  name!: string;

  @ApiProperty({ example: 'alice@example.com' })
  @Column({ type: 'varchar', length: 255, unique: true })
  email!: string;

  @ApiProperty({ enum: DELIVERY_COUNTRIES })
  @Column({ name: 'delivery_country', type: 'varchar', length: 10 })
  deliveryCountry!: DeliveryCountry;

  @ApiProperty({ enum: ORDER_CURRENCIES })
  @Column({ name: 'order_currency', type: 'varchar', length: 10 })
  orderCurrency!: OrderCurrency;
}
