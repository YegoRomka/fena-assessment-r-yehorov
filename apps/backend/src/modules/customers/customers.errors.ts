import { ErrorCode } from '@orders/shared';

import { DomainError } from '#common/errors/domain-error.js';

export class CustomerNotFoundError extends DomainError {
  constructor() {
    super(ErrorCode.CustomerNotFound, 'Customer not found');
  }
}

export class CustomerEmailRequiredError extends DomainError {
  constructor() {
    super(ErrorCode.CustomerEmailRequired, 'Customer email header is required');
  }
}
