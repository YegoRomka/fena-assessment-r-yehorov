import type { IncomingMessage, ServerResponse } from 'node:http';
import { HttpStatus, Logger } from '@nestjs/common';

const logger = new Logger('HTTP');

export function logHttpRequest(request: IncomingMessage, response: ServerResponse, next: () => void): void {
  const startedAt = process.hrtime.bigint();
  const url = (request as IncomingMessage & { originalUrl?: string }).originalUrl ?? request.url;

  response.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const responseStatus = response.statusCode as HttpStatus;
    const logLine = `${request.method} ${url} ${responseStatus} ${durationMs.toFixed(1)}ms`;

    if (responseStatus >= HttpStatus.INTERNAL_SERVER_ERROR) {
      logger.error(logLine);
    } else if (responseStatus >= HttpStatus.BAD_REQUEST) {
      logger.warn(logLine);
    } else {
      logger.log(logLine);
    }
  });

  next();
}
