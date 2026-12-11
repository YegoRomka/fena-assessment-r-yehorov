import type { Message } from '#common/entities/message.entity.js';

export interface MessageRequest {
  recipient: string;
  subject: string;
  body: string;
  idempotencyKey: string;
}

export type FailedMessage = Pick<Message, 'subject' | 'recipient' | 'failureReason' | 'createdAt'>;
