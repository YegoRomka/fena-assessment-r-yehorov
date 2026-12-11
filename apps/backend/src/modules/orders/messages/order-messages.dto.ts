import { ApiProperty } from '@nestjs/swagger';

import { MESSAGE_FAILURE_REASONS } from '#common/constants/message-failure-reasons.js';
import type { MessageFailureReason } from '#common/types/message-failure-reason.js';

export class FailedOrderMessage {
  @ApiProperty({ example: 'Order 100000245 confirmed' })
  subject!: string;

  @ApiProperty({ example: 'alice@example.com' })
  recipient!: string;

  @ApiProperty({
    enum: MESSAGE_FAILURE_REASONS,
    nullable: true,
    description:
      'recipient_rejected: the email provider refused the address; provider_unavailable: the provider did not ' +
      'accept the message after all retries; internal: an error on our side',
  })
  failureReason!: MessageFailureReason | null;

  @ApiProperty({ description: 'When the message was requested' })
  createdAt!: Date;
}
