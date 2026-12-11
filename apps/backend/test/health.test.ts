import 'reflect-metadata';

import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from '#modules/app.module.js';

import { configureApp } from '../src/app.setup.js';
import { prepareTestDatabase } from './test-database.js';

describe('health API', () => {
  let app: INestApplication;
  let baseUrl: string;

  before(async () => {
    process.env.DATABASE_URL = await prepareTestDatabase();
    app = await NestFactory.create(AppModule.forRoot(), { logger: false });
    configureApp(app);
    await app.listen(0);

    const address = (app.getHttpServer() as Server).address() as AddressInfo;

    baseUrl = `http://localhost:${address.port}/api`;
  });

  after(async () => {
    await app?.close();
  });

  it('reports that the process is alive', async () => {
    const response = await fetch(`${baseUrl}/health/live`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
  });

  it('reports that the service is ready when the database is up', async () => {
    const response = await fetch(`${baseUrl}/health/ready`);

    assert.equal(response.status, 200);

    const body = (await response.json()) as { status: string; info: { database: { status: string } } };

    assert.equal(body.status, 'ok');
    assert.equal(body.info.database.status, 'up');
  });
});
