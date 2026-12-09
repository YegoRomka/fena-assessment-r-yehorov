import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { ErrorCode } from '@orders/shared';

import type { Customer } from '#common/entities/customer.entity.js';
import { DomainError } from '#common/errors/domain-error.js';
import { ErrorResponseDto } from '#common/errors/error-response.dto.js';
import { ApiCustomerHeader, CurrentCustomer } from '#modules/customers/current-customer.decorator.js';

import { CreateOrderBody, OrderDetails, OrderItemsBody, OrderSummary, SetCouponBody } from './orders.dto.js';
import { OrdersService } from './orders.service.js';

const OrderId = (): ParameterDecorator =>
  Param(
    'id',
    new ParseUUIDPipe({ exceptionFactory: () => new DomainError(ErrorCode.OrderNotFound, 'Order not found') }),
  );

@ApiTags('orders')
@ApiCustomerHeader()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiCreatedResponse({ type: OrderDetails })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'INSUFFICIENT_STOCK, COUPON_ALREADY_USED' })
  @ApiUnprocessableEntityResponse({ type: ErrorResponseDto, description: 'PRODUCT_PRICE_UNAVAILABLE' })
  create(@CurrentCustomer() customer: Customer, @Body() body: CreateOrderBody): Promise<OrderDetails> {
    return this.ordersService.create(customer, body);
  }

  @Get()
  @ApiOkResponse({ type: [OrderSummary], description: 'New orders first, then the rest; newest first in each group' })
  list(@CurrentCustomer() customer: Customer): Promise<OrderSummary[]> {
    return this.ordersService.list(customer);
  }

  @Get(':id')
  @ApiOkResponse({ type: OrderDetails })
  get(@CurrentCustomer() customer: Customer, @OrderId() id: string): Promise<OrderDetails> {
    return this.ordersService.get(customer, id);
  }

  @Put(':id/items')
  @ApiOkResponse({ type: OrderDetails, description: 'Replaces all items of a new order' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'ORDER_NOT_EDITABLE, INSUFFICIENT_STOCK' })
  @ApiUnprocessableEntityResponse({ type: ErrorResponseDto, description: 'PRODUCT_PRICE_UNAVAILABLE' })
  replaceItems(
    @CurrentCustomer() customer: Customer,
    @OrderId() id: string,
    @Body() body: OrderItemsBody,
  ): Promise<OrderDetails> {
    return this.ordersService.replaceItems(customer, id, body);
  }

  @Put(':id/coupon')
  @ApiOkResponse({ type: OrderDetails, description: 'Applies or replaces the coupon; the previous one is returned' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'ORDER_NOT_EDITABLE, COUPON_ALREADY_USED' })
  setCoupon(
    @CurrentCustomer() customer: Customer,
    @OrderId() id: string,
    @Body() body: SetCouponBody,
  ): Promise<OrderDetails> {
    return this.ordersService.setCoupon(customer, id, body);
  }

  @Delete(':id/coupon')
  @ApiOkResponse({ type: OrderDetails, description: 'Removes the coupon and returns it to the customer' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'ORDER_NOT_EDITABLE' })
  removeCoupon(@CurrentCustomer() customer: Customer, @OrderId() id: string): Promise<OrderDetails> {
    return this.ordersService.removeCoupon(customer, id);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ type: OrderDetails })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'INVALID_STATUS_TRANSITION' })
  cancel(@CurrentCustomer() customer: Customer, @OrderId() id: string): Promise<OrderDetails> {
    return this.ordersService.cancel(customer, id);
  }
}
