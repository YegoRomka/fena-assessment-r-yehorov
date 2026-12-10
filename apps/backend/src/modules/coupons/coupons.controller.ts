import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import type { Customer } from '#common/entities/customer.entity.js';
import { ApiCustomerHeader, CurrentCustomer } from '#modules/customers/current-customer.decorator.js';

import { AvailableCoupon } from './coupons.dto.js';
import { CouponsService } from './coupons.service.js';

@ApiTags('coupons')
@ApiCustomerHeader()
@Controller('coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Get()
  @ApiOkResponse({ type: [AvailableCoupon], description: 'Coupons of the customer that are not used yet' })
  getAvailableCouponList(@CurrentCustomer() customer: Customer): Promise<AvailableCoupon[]> {
    return this.couponsService.getAvailableCouponList(customer.id);
  }
}
