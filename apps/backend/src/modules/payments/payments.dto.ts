import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import { PAYMENT_PROVIDER_NAME_MAX_LENGTH } from '#common/constants/payment-provider-name.js';
import { PaymentView } from '#modules/orders/orders.dto.js';

export class CreateOrderPaymentBody {
  @ApiPropertyOptional({ example: 'mock_a', description: 'Payment provider; the default one when omitted' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(PAYMENT_PROVIDER_NAME_MAX_LENGTH)
  provider?: string;
}

export class PaymentCheckout {
  @ApiProperty({ type: () => PaymentView })
  payment!: PaymentView;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Where the customer completes the payment; NULL when the payment is no longer in progress',
  })
  checkoutUrl!: string | null;
}
