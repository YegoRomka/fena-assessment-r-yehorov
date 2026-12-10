import { Catch, HttpException, HttpStatus, Logger, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import type { HttpAdapterHost } from '@nestjs/core';
import { ErrorCode, type ErrorResponse } from '@orders/shared';

import { DomainError } from './domain-error.js';
import { HTTP_STATUS_BY_ERROR_CODE } from './error-status.js';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const [responseStatus, responseBody] = AllExceptionsFilter.toErrorResponse(exception);

    if (responseStatus >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(exception instanceof Error ? (exception.stack ?? exception.message) : String(exception));
    }

    this.httpAdapterHost.httpAdapter.reply(host.switchToHttp().getResponse(), responseBody, responseStatus);
  }

  private static toErrorResponse(exception: unknown): [HttpStatus, ErrorResponse] {
    if (exception instanceof DomainError) {
      const responseBody: ErrorResponse = { code: exception.code, message: exception.message };

      if (exception.details !== undefined) {
        responseBody.details = exception.details;
      }

      return [HTTP_STATUS_BY_ERROR_CODE[exception.code], responseBody];
    }

    if (exception instanceof HttpException) {
      const responseStatus = exception.getStatus() as HttpStatus;

      if (responseStatus === HttpStatus.NOT_FOUND) {
        return [responseStatus, { code: ErrorCode.NotFound, message: exception.message }];
      }

      if (responseStatus < HttpStatus.INTERNAL_SERVER_ERROR) {
        return [responseStatus, { code: ErrorCode.ValidationFailed, message: exception.message }];
      }
    }

    return [HttpStatus.INTERNAL_SERVER_ERROR, { code: ErrorCode.InternalError, message: 'Internal server error' }];
  }
}
