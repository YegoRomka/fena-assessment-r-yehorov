import type { DataSource } from 'typeorm';

import { ORDER_PAYMENT_WINDOW_MINUTES } from '#common/constants/order-payment-window.js';
import { Message } from '#common/entities/message.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { Refund } from '#common/entities/refund.entity.js';

import { DUE_OFFSET_SECONDS } from './database-time.constants.js';
import type { ScheduledEntity } from './database-time.types.js';

async function makeAttemptDue(dataSource: DataSource, entity: ScheduledEntity, id: string): Promise<void> {
  await dataSource
    .createQueryBuilder()
    .update(entity)
    .set({ nextAttemptAt: () => 'now() - make_interval(secs => :dueOffsetSeconds)' })
    .where({ id })
    .setParameter('dueOffsetSeconds', DUE_OFFSET_SECONDS)
    .execute();
}

export function makePaymentDue(dataSource: DataSource, paymentId: string): Promise<void> {
  return makeAttemptDue(dataSource, Payment, paymentId);
}

export function makeRefundDue(dataSource: DataSource, refundId: string): Promise<void> {
  return makeAttemptDue(dataSource, Refund, refundId);
}

export function makeMessageDue(dataSource: DataSource, messageId: string): Promise<void> {
  return makeAttemptDue(dataSource, Message, messageId);
}

async function moveOrderCreation(dataSource: DataSource, orderId: string, offsetSeconds: number): Promise<void> {
  await dataSource
    .createQueryBuilder()
    .update(Order)
    .set({ createdAt: () => 'created_at - make_interval(mins => :paymentWindow, secs => :offsetSeconds)' })
    .where({ id: orderId })
    .setParameters({ paymentWindow: ORDER_PAYMENT_WINDOW_MINUTES, offsetSeconds })
    .execute();
}

export function moveOrderPastPaymentWindow(dataSource: DataSource, orderId: string): Promise<void> {
  return moveOrderCreation(dataSource, orderId, DUE_OFFSET_SECONDS);
}

export function moveOrderBeforePaymentWindowEnd(
  dataSource: DataSource,
  orderId: string,
  marginSeconds: number,
): Promise<void> {
  return moveOrderCreation(dataSource, orderId, -marginSeconds);
}

async function findSecondsUntilAttempt(dataSource: DataSource, entity: ScheduledEntity, id: string): Promise<number> {
  const row = await dataSource
    .createQueryBuilder(entity, 'e')
    .select('extract(epoch from e.nextAttemptAt - now())', 'seconds')
    .where('e.id = :id', { id })
    .getRawOne<{ seconds: string }>();

  return Number(row?.seconds);
}

export function findSecondsUntilNextAttempt(dataSource: DataSource, paymentId: string): Promise<number> {
  return findSecondsUntilAttempt(dataSource, Payment, paymentId);
}

export function findSecondsUntilRefundAttempt(dataSource: DataSource, refundId: string): Promise<number> {
  return findSecondsUntilAttempt(dataSource, Refund, refundId);
}

export function findSecondsUntilMessageAttempt(dataSource: DataSource, messageId: string): Promise<number> {
  return findSecondsUntilAttempt(dataSource, Message, messageId);
}

export async function postponeDueRows(
  dataSource: DataSource,
  entity: ScheduledEntity,
  postponeSeconds: number,
): Promise<void> {
  await dataSource
    .createQueryBuilder()
    .update(entity)
    .set({ nextAttemptAt: () => 'now() + make_interval(secs => :postponeSeconds)' })
    .where('next_attempt_at <= now()')
    .setParameter('postponeSeconds', postponeSeconds)
    .execute();
}
