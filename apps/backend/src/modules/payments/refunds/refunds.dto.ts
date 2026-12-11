import { ApiProperty } from '@nestjs/swagger';

import { RefundView } from '#modules/orders/orders.dto.js';

export class OrderRefund {
  @ApiProperty({
    type: () => RefundView,
    nullable: true,
    description: 'NULL when the order total is zero: the order is refunded at once, without a refund',
  })
  refund!: RefundView | null;
}
