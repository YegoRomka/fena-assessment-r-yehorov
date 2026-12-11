import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Customer } from '#common/entities/customer.entity.js';

import { CustomerNotFoundError } from './customers.errors.js';

@Injectable()
export class CustomersService {
  constructor(@InjectRepository(Customer) private readonly customerRepository: Repository<Customer>) {}

  async getCustomerByEmail(email: string): Promise<Customer> {
    const customer = await this.customerRepository
      .createQueryBuilder('c')
      .where('lower(c.email) = :email', { email: email.trim().toLowerCase() })
      .getOne();

    if (!customer) {
      throw new CustomerNotFoundError();
    }

    return customer;
  }

  getCustomerList(): Promise<Customer[]> {
    return this.customerRepository.find({ order: { id: 'ASC' } });
  }
}
