import { HttpStatus } from '@nestjs/common';

export const TEMPORARY_FAILURE_STATUSES: ReadonlySet<number> = new Set([
  HttpStatus.REQUEST_TIMEOUT,
  HttpStatus.TOO_MANY_REQUESTS,
]);

export const RECIPIENT_REJECTED_STATUS = HttpStatus.UNPROCESSABLE_ENTITY;
