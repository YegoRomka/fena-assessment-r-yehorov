import 'reflect-metadata';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { loadEnv } from '#config/env.js';
import { createLogger } from '#config/logger.js';
import { AppModule } from '#modules/app.module.js';

import { API_PREFIX, configureApp, SWAGGER_PATH } from './app.setup.js';

loadEnv();

const port = Number(process.env.PORT ?? 3000);

const app = await NestFactory.create(AppModule, { logger: createLogger() });

configureApp(app);
await app.listen(port);

const baseUrl = `http://localhost:${port}`;

Logger.log(`API: ${baseUrl}/${API_PREFIX}`, 'Bootstrap');
Logger.log(`Swagger UI: ${baseUrl}/${SWAGGER_PATH}`, 'Bootstrap');
