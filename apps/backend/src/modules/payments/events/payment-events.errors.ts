import { ErrorCode } from '@orders/shared';

import { DomainError } from '#common/errors/domain-error.js';

export class WebhookProviderNotFoundError extends DomainError {
  constructor(provider: string) {
    super(ErrorCode.NotFound, `Unknown payment provider ${provider}`);
  }
}

export class WebhookBodyNotJsonError extends DomainError {
  constructor() {
    super(ErrorCode.ValidationFailed, 'Webhook body must be JSON');
  }
}

export class WebhookBodyInvalidJsonError extends DomainError {
  constructor() {
    super(ErrorCode.ValidationFailed, 'Webhook body is not valid JSON');
  }
}

export class WebhookBodyNoDataError extends DomainError {
  constructor() {
    super(ErrorCode.ValidationFailed, 'Webhook body has no data object');
  }
}

export class InvalidWebhookSignatureError extends DomainError {
  constructor(message: string) {
    super(ErrorCode.InvalidWebhookSignature, message);
  }
}
