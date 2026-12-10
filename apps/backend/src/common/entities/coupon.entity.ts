import { ApiProperty } from '@nestjs/swagger';
import { Column, Entity, PrimaryColumn } from 'typeorm';

import { COUPON_CODE_LENGTH } from '#common/constants/coupon-code.js';
import { trimEndTransformer } from '#db/transformers/trim-end.transformer.js';

@Entity('coupons')
export class Coupon {
  @ApiProperty({ example: 'C001' })
  @PrimaryColumn({ name: 'customer_id', type: 'text' })
  customerId!: string;

  @ApiProperty({ example: 'ALLITEMS10' })
  @PrimaryColumn({ type: 'char', length: COUPON_CODE_LENGTH, transformer: trimEndTransformer })
  code!: string;

  @ApiProperty({ description: 'Read as "already used"' })
  @Column({ type: 'boolean', default: false })
  expired!: boolean;

  @ApiProperty({ example: 10 })
  @Column({ name: 'discount_percentage', type: 'int' })
  discountPercentage!: number;

  @ApiProperty({
    type: String,
    example: 'furniture',
    nullable: true,
    description: 'Product category; NULL means all products',
  })
  @Column({ type: 'varchar', length: 20, nullable: true })
  category!: string | null;
}
