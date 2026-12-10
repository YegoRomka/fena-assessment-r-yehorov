import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { Customer } from '#common/entities/customer.entity.js';
import { CustomersService } from '#modules/customers/customers.service.js';

@ApiTags('dev')
@Controller('dev/customers')
export class DevCustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  @ApiOkResponse({
    type: [Customer],
    description: 'All customers, for choosing one on the login screen; only when DEV_ENDPOINTS_ENABLED=true',
  })
  getCustomerList(): Promise<Customer[]> {
    return this.customersService.getCustomerList();
  }
}
