import { ApiProperty } from '@nestjs/swagger';
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

import { MESSAGE_FAILURE_REASONS } from '#common/constants/message-failure-reasons.js';
import { MessageStatus } from '#common/enums/message-status.js';
import type { MessageFailureReason } from '#common/types/message-failure-reason.js';

@Entity('messages')
export class Message {
  @ApiProperty({ format: 'uuid' })
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ApiProperty({ example: 'order:{id}:paid' })
  @Column({ name: 'idempotency_key', type: 'varchar', length: 100, unique: true })
  idempotencyKey!: string;

  @ApiProperty({ example: 'alice@example.com' })
  @Column({ type: 'varchar', length: 255 })
  recipient!: string;

  @ApiProperty()
  @Column({ type: 'text' })
  subject!: string;

  @ApiProperty({ description: 'Rendered HTML' })
  @Column({ type: 'text' })
  body!: string;

  @ApiProperty({ enum: MessageStatus, enumName: 'MessageStatus' })
  @Column({ type: 'smallint' })
  status!: MessageStatus;

  @ApiProperty()
  @Column({ type: 'int', default: 0 })
  attempts!: number;

  @ApiProperty()
  @Column({ name: 'next_attempt_at', type: 'timestamptz', default: () => 'now()' })
  nextAttemptAt!: Date;

  @ApiProperty({ type: String, nullable: true })
  @Column({ name: 'last_error', type: 'text', nullable: true })
  lastError!: string | null;

  @ApiProperty({ enum: MESSAGE_FAILURE_REASONS, nullable: true, description: 'Reason of the last failed attempt' })
  @Column({ name: 'failure_reason', type: 'varchar', length: 30, nullable: true })
  failureReason!: MessageFailureReason | null;

  @ApiProperty({ description: 'How many times the message was queued again after it failed' })
  @Column({ name: 'resend_count', type: 'int', default: 0 })
  resendCount!: number;

  @ApiProperty()
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @ApiProperty({ type: Date, nullable: true })
  @Column({ name: 'sent_at', type: 'timestamptz', nullable: true })
  sentAt!: Date | null;
}
