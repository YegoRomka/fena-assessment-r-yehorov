import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';

import { MessageStatus } from '#common/enums/message-status.js';
import { queryRows } from '#db/query.js';

export interface MessageRequest {
  recipient: string;
  subject: string;
  body: string;
  idempotencyKey: string;
}

@Injectable()
export class MessagesService {
  async request(manager: EntityManager, message: MessageRequest): Promise<void> {
    await queryRows(
      manager,
      `INSERT INTO messages (idempotency_key, recipient, subject, body, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (idempotency_key) DO NOTHING`,
      [message.idempotencyKey, message.recipient, message.subject, message.body, MessageStatus.Pending],
    );
  }
}
