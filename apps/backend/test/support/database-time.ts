import type { DataSource } from 'typeorm';

import { ORDER_PAYMENT_WINDOW_MINUTES } from '#common/constants/order-payment-window.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';

import { DUE_OFFSET_SECONDS } from './database-time.constants.js';

export async function makePaymentDue(dataSource: DataSource, paymentId: string): Promise<void> {
  await dataSource
    .createQueryBuilder()
    .update(Payment)
    .set({ nextAttemptAt: () => 'now() - make_interval(secs => :dueOffsetSeconds)' })
    .where({ id: paymentId })
    .setParameter('dueOffsetSeconds', DUE_OFFSET_SECONDS)
    .execute();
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

export async function findSecondsUntilNextAttempt(dataSource: DataSource, paymentId: string): Promise<number> {
  const row = await dataSource
    .createQueryBuilder(Payment, 'p')
    .select('extract(epoch from p.nextAttemptAt - now())', 'seconds')
    .where('p.id = :paymentId', { paymentId })
    .getRawOne<{ seconds: string }>();

  return Number(row?.seconds);
}
