import { ErrorCode } from '@orders/shared';

import { DomainError } from '#common/errors/domain-error.js';

export class RegionForGuestsOnlyError extends DomainError {
  constructor() {
    super(ErrorCode.ValidationFailed, 'country and currency are for guests only; a customer has their own');
  }
}

export class GuestCountryRequiredError extends DomainError {
  constructor() {
    super(ErrorCode.ValidationFailed, 'country is required without the customer email header');
  }
}
