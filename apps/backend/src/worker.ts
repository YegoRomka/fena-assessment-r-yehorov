import 'reflect-metadata';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { loadEnvFile } from '#config/env.js';
import { createLogger } from '#config/logger.js';
import { WorkerModule } from '#modules/worker.module.js';

loadEnvFile();

const app = await NestFactory.createApplicationContext(WorkerModule, { logger: createLogger() });

app.enableShutdownHooks();
Logger.log('Worker started', 'Bootstrap');
