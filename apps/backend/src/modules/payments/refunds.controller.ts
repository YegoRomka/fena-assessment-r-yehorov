import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiConflictResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { OrderIdParam } from '#common/decorators/uuid-param.js';
import type { Customer } from '#common/entities/customer.entity.js';
import { ErrorResponseDto } from '#common/errors/error-response.dto.js';
import { ApiCustomerHeader, CurrentCustomer } from '#modules/customers/current-customer.decorator.js';

import { OrderRefund } from './payments.dto.js';
import { RefundsService } from './refunds.service.js';

@ApiTags('refunds')
@ApiCustomerHeader()
@Controller('orders/:orderId/refunds')
export class RefundsController {
  constructor(private readonly refundsService: RefundsService) {}

  @Post('create')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    type: OrderRefund,
    description:
      'Creates a full refund of the paid order. The order stays paid until the provider confirms the refund; ' +
      'a refund the provider could not be reached for is sent later. An order with a zero total is refunded at once',
  })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'ORDER_NOT_REFUNDABLE, REFUND_IN_PROGRESS' })
  createOrderRefund(@CurrentCustomer() customer: Customer, @OrderIdParam() orderId: string): Promise<OrderRefund> {
    return this.refundsService.createOrderRefund(customer, orderId);
  }
}
