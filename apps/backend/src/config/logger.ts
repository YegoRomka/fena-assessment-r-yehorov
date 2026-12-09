import { ConsoleLogger, type LoggerService } from '@nestjs/common';

export function createLogger(): LoggerService {
  return new ConsoleLogger({ json: process.env.LOG_FORMAT === 'json' });
}
