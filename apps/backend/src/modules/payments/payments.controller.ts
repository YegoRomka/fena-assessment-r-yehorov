import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiConflictResponse, ApiOkResponse, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';

import { OrderIdParam, PaymentIdParam } from '#common/decorators/uuid-param.js';
import type { Customer } from '#common/entities/customer.entity.js';
import { ErrorResponseDto } from '#common/errors/error-response.dto.js';
import { ApiCustomerHeader, CurrentCustomer } from '#modules/customers/current-customer.decorator.js';
import { PaymentView } from '#modules/orders/orders.dto.js';

import { CreateOrderPaymentBody, PaymentCheckout } from './payments.dto.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('payments')
@ApiCustomerHeader()
@Controller('orders/:orderId/payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('create')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    type: PaymentCheckout,
    description:
      'Creates a payment, or continues the one in progress: a repeated request returns the same payment. ' +
      'An order with a zero total is paid at once, without a provider',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'ORDER_NOT_PAYABLE; details.reason: invalid_status (the order is not new), ' +
      'payment_window_closed (the order is new, but its 10 minutes have passed), ' +
      'payment_in_progress (another provider has a payment in progress, named in details.provider; cancel it first)',
  })
  @ApiServiceUnavailableResponse({
    type: ErrorResponseDto,
    description:
      'PAYMENT_PROVIDER_UNAVAILABLE; the provider did not answer. A payment that never reached it is recorded as failed ' +
      '(provider_unavailable), so the customer can retry or choose another provider at once',
  })
  createOrderPayment(
    @CurrentCustomer() customer: Customer,
    @OrderIdParam() orderId: string,
    @Body() body: CreateOrderPaymentBody,
  ): Promise<PaymentCheckout> {
    return this.paymentsService.createOrderPayment(customer, orderId, body);
  }

  @Post(':paymentId/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: PaymentView, description: 'The payment is canceled at the provider; the order stays new' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'PAYMENT_NOT_CANCELABLE' })
  @ApiServiceUnavailableResponse({
    type: ErrorResponseDto,
    description: 'PAYMENT_PROVIDER_UNAVAILABLE; repeat the request',
  })
  cancelOrderPayment(
    @CurrentCustomer() customer: Customer,
    @OrderIdParam() orderId: string,
    @PaymentIdParam() paymentId: string,
  ): Promise<PaymentView> {
    return this.paymentsService.cancelOrderPayment(customer, orderId, paymentId);
  }
}
