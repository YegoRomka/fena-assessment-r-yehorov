import 'reflect-metadata';

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { getApiConfig } from '#config/api.js';
import { loadEnvFile } from '#config/env.js';
import { createLogger } from '#config/logger.js';
import { AppModule } from '#modules/app.module.js';

import { API_PREFIX, configureApp, SWAGGER_PATH } from './app.setup.js';

loadEnvFile();

const { port } = getApiConfig();

const app = await NestFactory.create(AppModule.forRoot(), { logger: createLogger(), rawBody: true });

configureApp(app);
app.enableShutdownHooks();
await app.listen(port);

const baseUrl = `http://localhost:${port}`;

Logger.log(`API: ${baseUrl}/${API_PREFIX}`, 'Bootstrap');
Logger.log(`Swagger UI: ${baseUrl}/${SWAGGER_PATH}`, 'Bootstrap');
