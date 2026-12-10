import { ErrorCode } from '@orders/shared';

import { ApiError } from './api-error.ts';

export function toErrorCode(error: unknown): ErrorCode {
  return error instanceof ApiError ? error.code : ErrorCode.InternalError;
}
