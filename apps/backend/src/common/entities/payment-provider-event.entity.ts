import { ApiProperty } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';

import { PAYMENT_PROVIDER_NAME_MAX_LENGTH } from '#common/constants/payment-provider-name.js';

@Entity('payment_provider_events')
@Unique(['provider', 'providerEventId'])
export class PaymentProviderEvent {
  @ApiProperty({ format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: 'mock_a' })
  @Column({ type: 'varchar', length: PAYMENT_PROVIDER_NAME_MAX_LENGTH })
  provider!: string;

  @ApiProperty()
  @Column({ name: 'provider_event_id', type: 'text' })
  providerEventId!: string;

  @ApiProperty({ format: 'uuid' })
  @Column({ name: 'payment_id', type: 'uuid' })
  paymentId!: string;

  @ApiProperty({ type: String, format: 'uuid', nullable: true, description: 'Set for refund events only' })
  @Column({ name: 'refund_id', type: 'uuid', nullable: true })
  refundId!: string | null;

  @ApiProperty({ example: 'payment.succeeded' })
  @Column({ type: 'varchar', length: 50 })
  type!: string;

  @ApiProperty({ type: 'object', additionalProperties: true, description: 'Raw webhook body' })
  @Column({ type: 'jsonb' })
  payload!: Record<string, unknown>;

  @ApiProperty()
  @CreateDateColumn({ name: 'received_at', type: 'timestamptz' })
  receivedAt!: Date;
}
