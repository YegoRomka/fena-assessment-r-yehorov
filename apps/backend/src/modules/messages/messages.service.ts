import type { EntityManager } from 'typeorm';

import { Message } from '#common/entities/message.entity.js';
import { MessageStatus } from '#common/enums/message-status.js';

export interface MessageRequest {
  recipient: string;
  subject: string;
  body: string;
  idempotencyKey: string;
}

export class MessagesService {
  static async requestMessage(manager: EntityManager, message: MessageRequest): Promise<void> {
    await manager
      .createQueryBuilder()
      .insert()
      .into(Message)
      .values({
        idempotencyKey: message.idempotencyKey,
        recipient: message.recipient,
        subject: message.subject,
        body: message.body,
        status: MessageStatus.Pending,
      })
      .orIgnore()
      .updateEntity(false)
      .execute();
  }
}
