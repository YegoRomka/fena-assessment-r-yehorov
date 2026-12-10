import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ErrorCode } from '@orders/shared';
import { Repository } from 'typeorm';

import { Customer } from '#common/entities/customer.entity.js';
import { DomainError } from '#common/errors/domain-error.js';

@Injectable()
export class CustomersService {
  constructor(@InjectRepository(Customer) private readonly customerRepository: Repository<Customer>) {}

  async getCustomerByEmail(email: string): Promise<Customer> {
    const customer = await this.customerRepository
      .createQueryBuilder('c')
      .where('lower(c.email) = :email', { email: email.trim().toLowerCase() })
      .getOne();

    if (!customer) {
      throw new DomainError(ErrorCode.CustomerNotFound, 'Customer not found');
    }

    return customer;
  }

  getCustomerList(): Promise<Customer[]> {
    return this.customerRepository.find({ order: { id: 'ASC' } });
  }
}
