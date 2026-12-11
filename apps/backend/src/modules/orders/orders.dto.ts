import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ErrorCode, OrderStatus, PaymentStatus, RefundStatus } from '@orders/shared';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';

import { COUPON_CODE_LENGTH } from '#common/constants/coupon-code.js';
import { DELIVERY_COUNTRIES } from '#common/constants/delivery-countries.js';
import { MESSAGE_FAILURE_REASONS } from '#common/constants/message-failure-reasons.js';
import { ORDER_CURRENCIES } from '#common/constants/order-currencies.js';
import { REFUND_REASONS } from '#common/constants/refund-reasons.js';
import type { DeliveryCountry } from '#common/types/delivery-country.js';
import type { MessageFailureReason } from '#common/types/message-failure-reason.js';
import type { OrderCurrency } from '#common/types/order-currency.js';
import type { RefundReason } from '#common/types/refund-reason.js';
import type { StockCheckErrorCode } from '#modules/stock/stock.types.js';

const MAX_ORDER_ITEMS = 100;
const MAX_ORDER_ITEM_QUANTITY = 10_000;

export class OrderItemInput {
  @ApiProperty({ example: 'P001' })
  @IsString()
  @IsNotEmpty()
  productId!: string;

  @ApiProperty({ minimum: 1, maximum: MAX_ORDER_ITEM_QUANTITY, example: 1 })
  @IsInt()
  @Min(1)
  @Max(MAX_ORDER_ITEM_QUANTITY)
  quantity!: number;
}

export class CreateOrderBody {
  @ApiProperty({ type: () => [OrderItemInput], minItems: 1, maxItems: MAX_ORDER_ITEMS })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_ORDER_ITEMS)
  @ArrayUnique((item: OrderItemInput) => item.productId, { message: 'items must not repeat a product' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemInput)
  items!: OrderItemInput[];

  @ApiPropertyOptional({ example: 'ALLITEMS10', maxLength: COUPON_CODE_LENGTH })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(COUPON_CODE_LENGTH)
  couponCode?: string;
}

export class PreviewOrderBody extends CreateOrderBody {}

export class ChangeOrderCouponBody {
  @ApiProperty({
    type: String,
    nullable: true,
    example: 'ALLITEMS10',
    maxLength: COUPON_CODE_LENGTH,
    description: 'Coupon to apply; null removes the coupon',
  })
  @ValidateIf((body: ChangeOrderCouponBody) => body.couponCode !== null)
  @IsString()
  @IsNotEmpty()
  @MaxLength(COUPON_CODE_LENGTH)
  couponCode!: string | null;
}

export class OrderItemView {
  @ApiProperty({ example: 'P001' })
  productId!: string;

  @ApiProperty({ description: 'Product name at the time of ordering' })
  name!: string;

  @ApiProperty({ example: 'furniture', description: 'Product category; values come from the products' })
  category!: string;

  @ApiProperty({ example: 2 })
  quantity!: number;

  @ApiProperty({ description: 'Unit price, excluding VAT', example: 45000 })
  unitPriceMinor!: number;

  @ApiProperty({
    description: 'Unit price including VAT, for display; line amounts are computed from the price excluding VAT',
    example: 54000,
  })
  unitPriceWithVatMinor!: number;

  @ApiProperty({ description: 'Unit price times quantity, excluding VAT', example: 90000 })
  subtotalMinor!: number;

  @ApiProperty({ description: 'Coupon discount on this line, excluding VAT', example: 9000 })
  discountMinor!: number;

  @ApiProperty({ description: 'Line subtotal after discount, excluding VAT', example: 81000 })
  afterDiscountMinor!: number;

  @ApiProperty({ description: 'VAT on the line amount after discount', example: 16200 })
  vatMinor!: number;

  @ApiProperty({ description: 'Line amount including VAT', example: 97200 })
  totalMinor!: number;
}

export class OrderCouponView {
  @ApiProperty({ example: 'ALLITEMS10' })
  code!: string;

  @ApiProperty({ example: 10 })
  discountPercentage!: number;

  @ApiProperty({
    type: String,
    example: 'furniture',
    nullable: true,
    description: 'Product category; NULL means all products',
  })
  category!: string | null;
}

export class OrderTotals {
  @ApiProperty({ description: 'Sum of line subtotals, excluding VAT' })
  subtotalMinor!: number;

  @ApiProperty({ description: 'Sum of line discounts' })
  discountMinor!: number;

  @ApiProperty({ description: 'Subtotal after discount, excluding VAT' })
  afterDiscountMinor!: number;

  @ApiProperty({ description: 'Sum of line VAT' })
  vatMinor!: number;

  @ApiProperty({ description: 'Amount to pay, including VAT; sum of line totals' })
  totalMinor!: number;
}

export class RefundView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: RefundStatus, enumName: 'RefundStatus' })
  status!: RefundStatus;

  @ApiProperty({ enum: REFUND_REASONS })
  reason!: RefundReason;

  @ApiProperty({ type: String, nullable: true })
  failureReason!: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class PaymentView {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'mock_a' })
  provider!: string;

  @ApiProperty({ enum: PaymentStatus, enumName: 'PaymentStatus' })
  status!: PaymentStatus;

  @ApiProperty({ description: 'Amount in minor units, including VAT' })
  amountMinor!: number;

  @ApiProperty({ enum: ORDER_CURRENCIES })
  currency!: OrderCurrency;

  @ApiProperty({ type: String, nullable: true })
  failureReason!: string | null;

  @ApiProperty({ type: () => [RefundView], description: 'Oldest first' })
  refunds!: RefundView[];

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class OrderSummary {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 100_000_245, description: 'Readable order number; shown to the customer' })
  number!: number;

  @ApiProperty({ enum: OrderStatus, enumName: 'OrderStatus' })
  status!: OrderStatus;

  @ApiProperty({ enum: ORDER_CURRENCIES })
  currency!: OrderCurrency;

  @ApiProperty({ description: 'Amount to pay, including VAT' })
  totalMinor!: number;

  @ApiProperty({
    type: Date,
    nullable: true,
    description:
      'When an unpaid order expires: creation time (database time) plus the payment window; null when the order is not new',
  })
  expiresAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;
}

export class OrderStatusCount {
  @ApiProperty({ enum: OrderStatus, enumName: 'OrderStatus' })
  status!: OrderStatus;

  @ApiProperty({ description: 'Orders of the customer in this status', example: 2 })
  count!: number;
}

export class UnpaidOrderCount {
  @ApiProperty({ description: 'Orders of the customer that await payment (status new)', example: 1 })
  count!: number;
}

export class OrderDetails {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 100_000_245, description: 'Readable order number; shown to the customer' })
  number!: number;

  @ApiProperty({ enum: OrderStatus, enumName: 'OrderStatus' })
  status!: OrderStatus;

  @ApiProperty({ enum: ORDER_CURRENCIES })
  currency!: OrderCurrency;

  @ApiProperty({ enum: DELIVERY_COUNTRIES })
  deliveryCountry!: DeliveryCountry;

  @ApiProperty({ example: 20 })
  vatRatePercentage!: number;

  @ApiProperty({ type: () => OrderCouponView, nullable: true })
  coupon!: OrderCouponView | null;

  @ApiProperty({ type: () => [OrderItemView] })
  items!: OrderItemView[];

  @ApiProperty({ type: () => OrderTotals })
  totals!: OrderTotals;

  @ApiProperty({ type: () => [PaymentView], description: 'Oldest first' })
  payments!: PaymentView[];

  @ApiProperty({
    type: [String],
    example: ['mock_a', 'mock_b'],
    description:
      'Providers a payment can be created with now: empty when the order cannot be paid, only the provider of the ' +
      'payment in progress if there is one, only "free" when the total is zero',
  })
  paymentProviders!: string[];

  @ApiProperty({
    type: Date,
    nullable: true,
    description:
      'When an unpaid order expires: creation time (database time) plus the payment window; null when the order is not new',
  })
  expiresAt!: Date | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class UnavailableOrderItem {
  @ApiProperty({ example: 'P008' })
  productId!: string;

  @ApiProperty({ example: 1 })
  quantity!: number;

  @ApiProperty({
    enum: [ErrorCode.ProductNotFound, ErrorCode.ProductPriceUnavailable, ErrorCode.InsufficientStock],
    description: 'Why the item cannot be ordered now',
  })
  code!: StockCheckErrorCode;

  @ApiProperty({ type: String, nullable: true, description: 'Product name; null when the product does not exist' })
  name!: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 3,
    description:
      'Units that can be ordered now; null when the product does not exist or selling out of stock is allowed',
  })
  availableQuantity!: number | null;
}

export class PreviewOrderItemView extends OrderItemView {
  @ApiProperty({
    type: Number,
    nullable: true,
    example: 12,
    description: 'Units that can be ordered now; null when selling out of stock is allowed (no limit)',
  })
  availableQuantity!: number | null;
}

export class OrderPreview {
  @ApiProperty({ enum: ORDER_CURRENCIES })
  currency!: OrderCurrency;

  @ApiProperty({ enum: DELIVERY_COUNTRIES })
  deliveryCountry!: DeliveryCountry;

  @ApiProperty({ example: 20 })
  vatRatePercentage!: number;

  @ApiProperty({ type: () => OrderCouponView, nullable: true })
  coupon!: OrderCouponView | null;

  @ApiProperty({ type: () => [PreviewOrderItemView], description: 'Items that can be ordered now, by product id' })
  items!: PreviewOrderItemView[];

  @ApiProperty({
    type: () => [UnavailableOrderItem],
    description: 'Items that cannot be ordered now; they are not included in the totals',
  })
  unavailableItems!: UnavailableOrderItem[];

  @ApiProperty({ type: () => OrderTotals, description: 'Totals of the items that can be ordered now' })
  totals!: OrderTotals;
}

export class FailedOrderMessage {
  @ApiProperty({ example: 'Order 100000245 confirmed' })
  subject!: string;

  @ApiProperty({ example: 'alice@example.com' })
  recipient!: string;

  @ApiProperty({
    enum: MESSAGE_FAILURE_REASONS,
    nullable: true,
    description:
      'recipient_rejected: the email provider refused the address; provider_unavailable: the provider did not ' +
      'accept the message after all retries; internal: an error on our side',
  })
  failureReason!: MessageFailureReason | null;

  @ApiProperty({ description: 'When the message was requested' })
  createdAt!: Date;
}
