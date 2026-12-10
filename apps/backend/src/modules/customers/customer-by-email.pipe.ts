import { Injectable, type PipeTransform } from '@nestjs/common';
import { ErrorCode } from '@orders/shared';

import type { Customer } from '#common/entities/customer.entity.js';
import { DomainError } from '#common/errors/domain-error.js';

import { CustomersService } from './customers.service.js';

@Injectable()
export class CustomerByEmailPipe implements PipeTransform<string | undefined, Promise<Customer>> {
  constructor(private readonly customersService: CustomersService) {}

  transform(email: string | undefined): Promise<Customer> {
    if (!email?.trim()) {
      throw new DomainError(ErrorCode.CustomerEmailRequired, 'Customer email header is required');
    }

    return this.customersService.getCustomerByEmail(email);
  }
}
