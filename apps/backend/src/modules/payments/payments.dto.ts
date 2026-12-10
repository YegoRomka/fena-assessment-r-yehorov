import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

import { PAYMENT_PROVIDER_NAME_MAX_LENGTH } from '#common/constants/payment-provider-name.js';
import { PaymentView, RefundView } from '#modules/orders/orders.dto.js';

export class CreateOrderPaymentBody {
  @ApiPropertyOptional({
    example: 'mock_a',
    description:
      "Payment provider, one of the order's paymentProviders; the default one when omitted. " +
      'Ignored when the order total is zero',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(PAYMENT_PROVIDER_NAME_MAX_LENGTH)
  provider?: string;
}

export class PaymentCheckout {
  @ApiProperty({
    type: () => PaymentView,
    nullable: true,
    description: 'NULL when the order total is zero: the order is paid at once, without a payment',
  })
  payment!: PaymentView | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Where the customer completes the payment; NULL when the payment is no longer in progress',
  })
  checkoutUrl!: string | null;
}

export class OrderRefund {
  @ApiProperty({
    type: () => RefundView,
    nullable: true,
    description: 'NULL when the order total is zero: the order is refunded at once, without a refund',
  })
  refund!: RefundView | null;
}
