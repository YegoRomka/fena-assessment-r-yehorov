import 'reflect-metadata';

import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { HealthModule } from '#modules/health/health.module.js';

import { configureApp } from '../src/app.setup.js';

describe('health API', () => {
  let app: INestApplication;
  let baseUrl: string;

  before(async () => {
    app = await NestFactory.create(HealthModule, { logger: false });
    configureApp(app);
    await app.listen(0);

    const address = (app.getHttpServer() as Server).address() as AddressInfo;

    baseUrl = `http://localhost:${address.port}/api`;
  });

  after(async () => {
    await app?.close();
  });

  it('reports that the service is up', async () => {
    const response = await fetch(`${baseUrl}/health`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  });
});
