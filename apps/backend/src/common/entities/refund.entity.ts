import { ApiProperty } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

import { RefundStatus } from '#common/enums/refund-status.js';

@Entity('refunds')
export class Refund {
  @ApiProperty({
    format: 'uuid',
    description: 'Generated before the provider call; idempotency key and merchant reference',
  })
  @PrimaryColumn({ type: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  @Column({ name: 'payment_id', type: 'uuid' })
  paymentId!: string;

  @ApiProperty({ type: String, nullable: true, description: 'NULL until the provider has answered' })
  @Column({ name: 'provider_refund_id', type: 'text', nullable: true })
  providerRefundId!: string | null;

  @ApiProperty({ enum: RefundStatus, enumName: 'RefundStatus' })
  @Column({ type: 'smallint' })
  status!: RefundStatus;

  @ApiProperty({ example: 'customer_request' })
  @Column({ type: 'varchar', length: 30 })
  reason!: string;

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
