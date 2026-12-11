import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Post, Put } from '@nestjs/common';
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
  ApplyOrderCouponBody,
  CreateOrderBody,
  OrderDetails,
  OrderPreview,
  OrderSummary,
  PreviewOrderBody,
  ReplaceOrderItemsBody,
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

  @Get(':orderId')
  @ApiOkResponse({ type: OrderDetails })
  getOrderDetails(@CurrentCustomer() customer: Customer, @OrderIdParam() orderId: string): Promise<OrderDetails> {
    return this.ordersService.getOrderDetails(customer, orderId);
  }

  @Put(':orderId/items')
  @ApiOkResponse({ type: OrderDetails, description: 'Replaces all items of a new order' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'ORDER_NOT_EDITABLE, INSUFFICIENT_STOCK' })
  @ApiUnprocessableEntityResponse({ type: ErrorResponseDto, description: 'PRODUCT_PRICE_UNAVAILABLE' })
  replaceOrderItems(
    @CurrentCustomer() customer: Customer,
    @OrderIdParam() orderId: string,
    @Body() body: ReplaceOrderItemsBody,
  ): Promise<OrderDetails> {
    return this.ordersService.replaceOrderItems(customer, orderId, body);
  }

  @Put(':orderId/coupon')
  @ApiOkResponse({ type: OrderDetails, description: 'Applies or replaces the coupon; the previous one is returned' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'ORDER_NOT_EDITABLE, COUPON_ALREADY_USED' })
  applyOrderCoupon(
    @CurrentCustomer() customer: Customer,
    @OrderIdParam() orderId: string,
    @Body() body: ApplyOrderCouponBody,
  ): Promise<OrderDetails> {
    return this.ordersService.applyOrderCoupon(customer, orderId, body);
  }

  @Delete(':orderId/coupon')
  @ApiOkResponse({ type: OrderDetails, description: 'Removes the coupon and returns it to the customer' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'ORDER_NOT_EDITABLE' })
  removeOrderCoupon(@CurrentCustomer() customer: Customer, @OrderIdParam() orderId: string): Promise<OrderDetails> {
    return this.ordersService.removeOrderCoupon(customer, orderId);
  }

  @Post(':orderId/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: OrderDetails })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'INVALID_STATUS_TRANSITION' })
  cancelOrder(@CurrentCustomer() customer: Customer, @OrderIdParam() orderId: string): Promise<OrderDetails> {
    return this.ordersService.cancelOrder(customer, orderId);
  }

  @Post(':orderId/statement')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiAcceptedResponse({ description: 'Queues an email with the order statement to the customer; each call sends one' })
  requestOrderStatement(@CurrentCustomer() customer: Customer, @OrderIdParam() orderId: string): Promise<void> {
    return this.ordersService.requestOrderStatement(customer, orderId);
  }
}
