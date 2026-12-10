import { isUUID } from 'class-validator';
import type { EntityManager } from 'typeorm';

import { Payment } from '#common/entities/payment.entity.js';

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
