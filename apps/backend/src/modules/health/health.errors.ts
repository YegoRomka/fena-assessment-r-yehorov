import { ErrorCode } from '@orders/shared';

import { DomainError } from '#common/errors/domain-error.js';

export class ServiceNotReadyError extends DomainError {
  constructor(healthCheckResult: unknown) {
    super(ErrorCode.ServiceNotReady, 'Service is not ready: a dependency is down', healthCheckResult);
  }
}
