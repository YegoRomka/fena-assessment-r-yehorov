import { Injectable, type PipeTransform } from '@nestjs/common';

import type { Customer } from '#common/entities/customer.entity.js';

import { CustomerEmailRequiredError } from './customers.errors.js';
import { CustomersService } from './customers.service.js';

@Injectable()
export class CustomerByEmailPipe implements PipeTransform<string | undefined, Promise<Customer>> {
  constructor(private readonly customersService: CustomersService) {}

  transform(email: string | undefined): Promise<Customer> {
    if (!email?.trim()) {
      throw new CustomerEmailRequiredError();
    }

    return this.customersService.getCustomerByEmail(email);
  }
}
