import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, PrimaryColumn } from 'typeorm';

import { DELIVERY_COUNTRIES } from '#common/constants/delivery-countries.js';
import type { DeliveryCountry } from '#common/types/delivery-country.js';

@Entity('vat_rates')
export class VatRate {
  @ApiProperty({ enum: DELIVERY_COUNTRIES })
  @PrimaryColumn({ type: 'varchar', length: 10 })
  country!: DeliveryCountry;

  @ApiProperty({ description: 'Moment the rate takes effect' })
  @PrimaryColumn({ name: 'valid_from', type: 'timestamptz' })
  validFrom!: Date;

  @ApiProperty({ example: 20 })
  @Column({ name: 'rate_percentage', type: 'int' })
  ratePercentage!: number;
}
