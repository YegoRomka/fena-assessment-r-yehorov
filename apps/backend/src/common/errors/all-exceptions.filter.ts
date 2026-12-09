import { Catch, HttpException, HttpStatus, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { HttpAdapterHost } from '@nestjs/core';
import { ErrorCode, type ErrorResponse } from '@orders/shared';

import { DomainError } from './domain-error.js';
import { ERROR_STATUS } from './error-status.js';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  constructor(private readonly adapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const [status, body] = this.toResponse(exception);
    if (status >= 500) {
      this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
    }

    this.adapterHost.httpAdapter.reply(host.switchToHttp().getResponse(), body, status);
  }

  private toResponse(exception: unknown): [number, ErrorResponse] {
    if (exception instanceof DomainError) {
      const body: ErrorResponse = { code: exception.code, message: exception.message };
      if (exception.details !== undefined) {
        body.details = exception.details;
      }

      return [ERROR_STATUS[exception.code], body];
    }

    if (exception instanceof HttpException) {
      const status: number = exception.getStatus();
      if (status === (HttpStatus.NOT_FOUND as number)) {
        return [status, { code: ErrorCode.NotFound, message: exception.message }];
      }

      if (status < 500) {
        return [status, { code: ErrorCode.ValidationFailed, message: exception.message }];
      }
    }

    return [HttpStatus.INTERNAL_SERVER_ERROR, { code: ErrorCode.InternalError, message: 'Internal server error' }];
  }
}
