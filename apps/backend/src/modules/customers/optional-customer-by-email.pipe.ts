import { Injectable, type PipeTransform } from '@nestjs/common';

import type { Customer } from '#common/entities/customer.entity.js';

import { CustomersService } from './customers.service.js';

@Injectable()
export class OptionalCustomerByEmailPipe implements PipeTransform<string | undefined, Promise<Customer | null>> {
  constructor(private readonly customersService: CustomersService) {}

  async transform(email: string | undefined): Promise<Customer | null> {
    if (!email?.trim()) {
      return null;
    }

    return this.customersService.getCustomerByEmail(email);
  }
}
