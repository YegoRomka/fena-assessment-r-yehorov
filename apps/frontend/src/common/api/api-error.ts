import { ErrorCode, type ErrorResponse } from '@orders/shared';

const ERROR_CODES = new Set<string>(Object.values(ErrorCode));

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function isErrorResponse(body: unknown): body is ErrorResponse {
  return (
    typeof body === 'object' &&
    body !== null &&
    'code' in body &&
    typeof body.code === 'string' &&
    ERROR_CODES.has(body.code)
  );
}

export function toApiError(status: number, body: unknown): ApiError {
  if (isErrorResponse(body)) {
    return new ApiError(status, body.code, body.message, body.details);
  }

  return new ApiError(status, ErrorCode.InternalError, `Unexpected response with status ${status}`);
}
