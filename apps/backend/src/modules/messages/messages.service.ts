import { In, type EntityManager } from 'typeorm';

import { Message } from '#common/entities/message.entity.js';
import { MessageStatus } from '#common/enums/message-status.js';

import type { FailedMessage, MessageRequest } from './messages.types.js';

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

  static async findFailedMessages(manager: EntityManager, idempotencyKeys: string[]): Promise<FailedMessage[]> {
    return manager.find(Message, {
      select: { subject: true, recipient: true, failureReason: true, createdAt: true },
      where: { idempotencyKey: In(idempotencyKeys), status: MessageStatus.Failed },
      order: { createdAt: 'ASC' },
    });
  }

  static async resendFailedMessages(manager: EntityManager, idempotencyKeys: string[]): Promise<number> {
    const result = await manager.update(
      Message,
      { idempotencyKey: In(idempotencyKeys), status: MessageStatus.Failed },
      {
        status: MessageStatus.Pending,
        attempts: 0,
        nextAttemptAt: () => 'now()',
        resendCount: () => 'resend_count + 1',
      },
    );

    return result.affected ?? 0;
  }
}
