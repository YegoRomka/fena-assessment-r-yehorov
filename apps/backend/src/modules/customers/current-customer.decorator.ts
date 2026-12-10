import type { IncomingMessage } from 'node:http';
import { applyDecorators, createParamDecorator, type ExecutionContext } from '@nestjs/common';
import { ApiBadRequestResponse, ApiHeader, ApiNotFoundResponse } from '@nestjs/swagger';
import { CUSTOMER_EMAIL_HEADER } from '@orders/shared';

import { ErrorResponseDto } from '#common/errors/error-response.dto.js';

import { CustomerByEmailPipe } from './customer-by-email.pipe.js';
import { OptionalCustomerByEmailPipe } from './optional-customer-by-email.pipe.js';

const CustomerEmailHeader = createParamDecorator((_data: unknown, context: ExecutionContext): string | undefined => {
  const headerValue = context.switchToHttp().getRequest<IncomingMessage>().headers[CUSTOMER_EMAIL_HEADER];

  return Array.isArray(headerValue) ? headerValue[0] : headerValue;
});

export const CurrentCustomer = (): ParameterDecorator => CustomerEmailHeader(undefined, CustomerByEmailPipe);

export const OptionalCurrentCustomer = (): ParameterDecorator =>
  CustomerEmailHeader(undefined, OptionalCustomerByEmailPipe);

export const ApiCustomerHeader = (): ClassDecorator & MethodDecorator =>
  applyDecorators(
    ApiHeader({
      name: CUSTOMER_EMAIL_HEADER,
      required: true,
      description: 'Customer email',
      example: 'alice@example.com',
    }),
    ApiBadRequestResponse({ type: ErrorResponseDto, description: 'VALIDATION_FAILED, CUSTOMER_EMAIL_REQUIRED' }),
    ApiNotFoundResponse({ type: ErrorResponseDto, description: 'CUSTOMER_NOT_FOUND and resource not found codes' }),
  );

export const ApiOptionalCustomerHeader = (): ClassDecorator & MethodDecorator =>
  applyDecorators(
    ApiHeader({
      name: CUSTOMER_EMAIL_HEADER,
      required: false,
      description: 'Customer email; without it the request is served as a guest',
      example: 'alice@example.com',
    }),
    ApiNotFoundResponse({ type: ErrorResponseDto, description: 'CUSTOMER_NOT_FOUND and resource not found codes' }),
  );
