import type { Message } from '#common/entities/message.entity.js';
import type { Payment } from '#common/entities/payment.entity.js';
import type { Refund } from '#common/entities/refund.entity.js';

export type ScheduledEntity = typeof Payment | typeof Refund | typeof Message;
