import 'reflect-metadata';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { loadEnvFile } from '#config/env.js';
import { createLogger } from '#config/logger.js';
import { getWorkerJobs } from '#config/worker.js';
import { WorkerModule } from '#modules/worker.module.js';

loadEnvFile();

const workerJobs = getWorkerJobs();
const app = await NestFactory.createApplicationContext(WorkerModule.forJobs(workerJobs), { logger: createLogger() });

app.enableShutdownHooks();
Logger.log(`Worker started with jobs: ${workerJobs.join(', ')}`, 'Bootstrap');
