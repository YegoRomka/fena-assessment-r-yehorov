import { ConsoleLogger, type LoggerService } from '@nestjs/common';

const JSON_LOGS = false;

export function createLogger(): LoggerService {
  return new ConsoleLogger({ json: JSON_LOGS });
}
