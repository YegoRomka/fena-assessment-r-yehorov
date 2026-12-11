import type { ValidationError } from '@nestjs/common';
import { ErrorCode } from '@orders/shared';

import { DomainError } from './domain-error.js';

interface FieldError {
  field: string;
  constraints: string[];
}

function flattenValidationErrors(errors: ValidationError[], parentField = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parentField ? `${parentField}.${error.property}` : error.property;
    const ownFieldErrors = error.constraints ? [{ field, constraints: Object.values(error.constraints) }] : [];

    return [...ownFieldErrors, ...flattenValidationErrors(error.children ?? [], field)];
  });
}

export class ValidationFailedError extends DomainError {
  constructor(errors: ValidationError[]) {
    super(ErrorCode.ValidationFailed, 'Validation failed', flattenValidationErrors(errors));
  }
}
