import { Body, Controller, Get, HttpCode, HttpStatus, Post, Put } from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';

import { OrderIdParam } from '#common/decorators/uuid-param.js';
import type { Customer } from '#common/entities/customer.entity.js';
import { ErrorResponseDto } from '#common/errors/error-response.dto.js';
import { ApiCustomerHeader, CurrentCustomer } from '#modules/customers/current-customer.decorator.js';

import {
  ChangeOrderCouponBody,
  CreateOrderBody,
  FailedOrderMessage,
  OrderDetails,
  OrderPreview,
  OrderStatusCount,
  OrderSummary,
  PreviewOrderBody,
  UnpaidOrderCount,
} from './orders.dto.js';
import { OrdersService } from './orders.service.js';

@ApiTags('orders')
@ApiCustomerHeader()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('create')
  @ApiCreatedResponse({ type: OrderDetails })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'INSUFFICIENT_STOCK, COUPON_ALREADY_USED' })
  @ApiUnprocessableEntityResponse({ type: ErrorResponseDto, description: 'PRODUCT_PRICE_UNAVAILABLE' })
  createOrder(@CurrentCustomer() customer: Customer, @Body() body: CreateOrderBody): Promise<OrderDetails> {
    return this.ordersService.createOrder(customer, body);
  }

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    type: OrderPreview,
    description:
      'Prices a cart like an order would be priced now, without creating it, reserving stock or using the coupon',
  })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'COUPON_ALREADY_USED' })
  previewOrder(@CurrentCustomer() customer: Customer, @Body() body: PreviewOrderBody): Promise<OrderPreview> {
    return this.ordersService.previewOrder(customer, body);
  }

  @Get()
  @ApiOkResponse({ type: [OrderSummary], description: 'New orders first, then the rest; newest first in each group' })
  getCustomerOrderList(@CurrentCustomer() customer: Customer): Promise<OrderSummary[]> {
    return this.ordersService.getCustomerOrderList(customer);
  }

  @Get('unpaid-count')
  @ApiOkResponse({ type: UnpaidOrderCount, description: 'A light check for the navigation badge' })
  getUnpaidOrderCount(@CurrentCustomer() customer: Customer): Promise<UnpaidOrderCount> {
    return this.ordersService.getUnpaidOrderCount(customer);
  }

  @Get('status-counts')
  @ApiOkResponse({
    type: [OrderStatusCount],
    description: 'Number of orders of the customer in every status, zero included, in the order of OrderStatus',
  })
  getOrderStatusCounts(@CurrentCustomer() customer: Customer): Promise<OrderStatusCount[]> {
    return this.ordersService.getOrderStatusCounts(customer);
  }

  @Get(':orderId')
  @ApiOkResponse({ type: OrderDetails })
  getOrderDetails(@CurrentCustomer() customer: Customer, @OrderIdParam() orderId: string): Promise<OrderDetails> {
    return this.ordersService.getOrderDetails(customer, orderId);
  }

  @Put(':orderId/coupon')
  @ApiOkResponse({
    type: OrderDetails,
    description: 'Applies, replaces or removes (couponCode null) the coupon; the previous one is returned',
  })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'ORDER_NOT_EDITABLE: the order is not new (details.status), a payment is in progress ' +
      '(details.reason payment_in_progress) or the payment window is over (details.reason payment_window_closed); ' +
      'COUPON_ALREADY_USED',
  })
  changeOrderCoupon(
    @CurrentCustomer() customer: Customer,
    @OrderIdParam() orderId: string,
    @Body() body: ChangeOrderCouponBody,
  ): Promise<OrderDetails> {
    return this.ordersService.changeOrderCoupon(customer, orderId, body);
  }

  @Post(':orderId/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: OrderDetails })
  @ApiConflictResponse({
    type: ErrorResponseDto,
    description:
      'INVALID_STATUS_TRANSITION: the order is not new (details.status) or its payment window is over ' +
      '(details.reason payment_window_closed)',
  })
  cancelOrder(@CurrentCustomer() customer: Customer, @OrderIdParam() orderId: string): Promise<OrderDetails> {
    return this.ordersService.cancelOrder(customer, orderId);
  }

  @Post(':orderId/statement')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse({ description: 'Queues an email with the order statement to the customer; each call sends one' })
  requestOrderStatement(@CurrentCustomer() customer: Customer, @OrderIdParam() orderId: string): Promise<void> {
    return this.ordersService.requestOrderStatement(customer, orderId);
  }

  @Get(':orderId/failed-messages')
  @ApiOkResponse({
    type: [FailedOrderMessage],
    description:
      'Emails about the order that were not sent after all retries, oldest first; statements are not included',
  })
  getFailedOrderMessages(
    @CurrentCustomer() customer: Customer,
    @OrderIdParam() orderId: string,
  ): Promise<FailedOrderMessage[]> {
    return this.ordersService.getFailedOrderMessages(customer, orderId);
  }

  @Post(':orderId/failed-messages/resend')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse({
    description:
      'Queues the failed emails about the order again with a fresh retry budget; does nothing when none failed',
  })
  resendFailedOrderMessages(@CurrentCustomer() customer: Customer, @OrderIdParam() orderId: string): Promise<void> {
    return this.ordersService.resendFailedOrderMessages(customer, orderId);
  }
}
