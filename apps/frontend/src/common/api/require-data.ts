import { ErrorCode } from '@orders/shared';

import { ApiError } from './api-error.ts';

export function requireData<T>({ data }: { data?: T }): T {
  if (data === undefined) {
    throw new ApiError(500, ErrorCode.InternalError, 'Response without a body');
  }

  return data;
}
