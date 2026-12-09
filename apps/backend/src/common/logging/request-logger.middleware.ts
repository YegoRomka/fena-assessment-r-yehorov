import type { IncomingMessage, ServerResponse } from 'node:http';
import { Logger } from '@nestjs/common';

const logger = new Logger('HTTP');

export function requestLogger(req: IncomingMessage, res: ServerResponse, next: () => void): void {
  const startedAt = process.hrtime.bigint();
  const url = (req as IncomingMessage & { originalUrl?: string }).originalUrl ?? req.url;

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const line = `${req.method} ${url} ${res.statusCode} ${durationMs.toFixed(1)}ms`;
    if (res.statusCode >= 500) {
      logger.error(line);
    } else if (res.statusCode >= 400) {
      logger.warn(line);
    } else {
      logger.log(line);
    }
  });
  next();
}
