import { Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiAcceptedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { OrderIdParam } from '#common/decorators/uuid-param.js';
import type { Customer } from '#common/entities/customer.entity.js';
import { ApiCustomerHeader, CurrentCustomer } from '#modules/customers/current-customer.decorator.js';

import { FailedOrderMessage } from './order-messages.dto.js';
import { OrderMessagesService } from './order-messages.service.js';

@ApiTags('orders')
@ApiCustomerHeader()
@Controller('orders/:orderId')
export class OrderMessagesController {
  constructor(private readonly orderMessagesService: OrderMessagesService) {}

  @Post('statement')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse({ description: 'Queues an email with the order statement to the customer; each call sends one' })
  requestOrderStatement(@CurrentCustomer() customer: Customer, @OrderIdParam() orderId: string): Promise<void> {
    return this.orderMessagesService.requestOrderStatement(customer, orderId);
  }

  @Get('failed-messages')
  @ApiOkResponse({
    type: [FailedOrderMessage],
    description:
      'Emails about the order that were not sent after all retries, oldest first; statements are not included',
  })
  getFailedOrderMessages(
    @CurrentCustomer() customer: Customer,
    @OrderIdParam() orderId: string,
  ): Promise<FailedOrderMessage[]> {
    return this.orderMessagesService.getFailedOrderMessages(customer, orderId);
  }

  @Post('failed-messages/resend')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse({
    description:
      'Queues the failed emails about the order again with a fresh retry budget; does nothing when none failed',
  })
  resendFailedOrderMessages(@CurrentCustomer() customer: Customer, @OrderIdParam() orderId: string): Promise<void> {
    return this.orderMessagesService.resendFailedOrderMessages(customer, orderId);
  }
}
