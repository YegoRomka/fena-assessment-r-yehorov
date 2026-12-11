import { ErrorCode } from '@orders/shared';

import { ApiError } from './api-error.ts';
import { INTERNAL_SERVER_ERROR_STATUS } from './api.constants.ts';

export function requireData<T>({ data }: { data?: T }): T {
  if (data === undefined) {
    throw new ApiError(INTERNAL_SERVER_ERROR_STATUS, ErrorCode.InternalError, 'Response without a body');
  }

  return data;
}
