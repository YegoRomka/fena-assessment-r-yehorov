import { isUUID } from 'class-validator';
import type { EntityManager } from 'typeorm';

import { Payment } from '#common/entities/payment.entity.js';
import { Refund } from '#common/entities/refund.entity.js';

export async function findPaymentByMerchantReference(
  manager: EntityManager,
  providerName: string,
  merchantReference: string,
): Promise<Payment | null> {
  if (!isUUID(merchantReference)) {
    return null;
  }

  return manager.findOneBy(Payment, { id: merchantReference, provider: providerName });
}

export async function findRefundByMerchantReference(
  manager: EntityManager,
  providerName: string,
  merchantReference: string,
): Promise<Refund | null> {
  if (!isUUID(merchantReference)) {
    return null;
  }

  return manager
    .createQueryBuilder(Refund, 'r')
    .innerJoinAndSelect('r.payment', 'p')
    .where('r.id = :refundId', { refundId: merchantReference })
    .andWhere('p.provider = :providerName', { providerName })
    .getOne();
}
