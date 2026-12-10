import type { EntityManager } from 'typeorm';

import { VatRate } from '#common/entities/vat-rate.entity.js';
import type { DeliveryCountry } from '#common/types/delivery-country.js';

export async function getCurrentVatRate(manager: EntityManager, country: DeliveryCountry): Promise<number> {
  const vatRate = await manager
    .getRepository(VatRate)
    .createQueryBuilder('v')
    .where('v.country = :country', { country })
    .andWhere('v.validFrom <= now()')
    .orderBy('v.validFrom', 'DESC')
    .getOne();

  if (!vatRate) {
    throw new Error(`No VAT rate in effect for ${country}`);
  }

  return vatRate.ratePercentage;
}
