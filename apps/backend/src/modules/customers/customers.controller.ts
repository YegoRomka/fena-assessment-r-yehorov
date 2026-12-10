import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Customer } from '#common/entities/customer.entity.js';

import { ApiCustomerHeader, CurrentCustomer } from './current-customer.decorator.js';

@ApiTags('customers')
@ApiCustomerHeader()
@Controller('customers')
export class CustomersController {
  @Get('me')
  @ApiOkResponse({ type: Customer, description: 'The customer identified by the email header' })
  getCurrentCustomer(@CurrentCustomer() customer: Customer): Customer {
    return customer;
  }
}
