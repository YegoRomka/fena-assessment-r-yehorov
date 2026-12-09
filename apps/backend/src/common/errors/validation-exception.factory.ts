import type { ValidationError } from '@nestjs/common';
import { ErrorCode } from '@orders/shared';

import { DomainError } from './domain-error.js';

interface FieldError {
  field: string;
  constraints: string[];
}

function flatten(errors: ValidationError[], parent = ''): FieldError[] {
  return errors.flatMap((error) => {
    const field = parent ? `${parent}.${error.property}` : error.property;
    const own = error.constraints ? [{ field, constraints: Object.values(error.constraints) }] : [];

    return [...own, ...flatten(error.children ?? [], field)];
  });
}

export function validationExceptionFactory(errors: ValidationError[]): DomainError {
  return new DomainError(ErrorCode.ValidationFailed, 'Validation failed', flatten(errors));
}
