import { ApiProperty } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

import { ORDER_CURRENCIES } from '#common/constants/order-currencies.js';
import { PaymentStatus } from '#common/enums/payment-status.js';
import type { OrderCurrency } from '#common/types/order-currency.js';
import { bigintTransformer } from '#db/transformers/bigint.transformer.js';

@Entity('payments')
export class Payment {
  @ApiProperty({
    format: 'uuid',
    description: 'Generated before the provider call; idempotency key and merchant reference',
  })
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  @Column({ name: 'order_id', type: 'uuid' })
  orderId!: string;

  @ApiProperty({ example: 'mock_a' })
  @Column({ type: 'varchar', length: 20 })
  provider!: string;

  @ApiProperty({ type: String, nullable: true, description: 'NULL until the provider has answered' })
  @Column({ name: 'provider_payment_id', type: 'text', nullable: true })
  providerPaymentId!: string | null;

  @ApiProperty({ enum: PaymentStatus, enumName: 'PaymentStatus' })
  @Column({ type: 'smallint' })
  status!: PaymentStatus;

  @ApiProperty({ description: 'Amount in minor units, including VAT' })
  @Column({ name: 'amount_minor', type: 'bigint', transformer: bigintTransformer })
  amountMinor!: number;

  @ApiProperty({ enum: ORDER_CURRENCIES })
  @Column({ type: 'varchar', length: 10 })
  currency!: OrderCurrency;

  @ApiProperty({ type: String, nullable: true })
  @Column({ name: 'failure_reason', type: 'text', nullable: true })
  failureReason!: string | null;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ApiProperty()
  @Column({ name: 'updated_at', type: 'timestamptz', default: () => 'now()' })
  updatedAt!: Date;
}
