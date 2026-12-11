import { RefundStatus } from '@orders/shared';
import type { EntityManager } from 'typeorm';

import { Refund } from '#common/entities/refund.entity.js';
import type { RefundReason } from '#common/types/refund-reason.js';
import type { InsertedRefundRow } from '#modules/payments/refunds/refunds.types.js';

export async function insertPendingRefund(
  manager: EntityManager,
  paymentId: string,
  reason: RefundReason,
  sendDelaySeconds = 0,
): Promise<string> {
  const insertResult = await manager
    .createQueryBuilder()
    .insert()
    .into(Refund)
    .values({
      paymentId,
      providerRefundId: null,
      status: RefundStatus.Pending,
      reason,
      failureReason: null,
      nextAttemptAt: () => 'now() + make_interval(secs => :sendDelaySeconds)',
    })
    .setParameter('sendDelaySeconds', sendDelaySeconds)
    .returning(['id'])
    .updateEntity(false)
    .execute();
  const [insertedRefund] = insertResult.raw as InsertedRefundRow[];

  return insertedRefund.id;
}
