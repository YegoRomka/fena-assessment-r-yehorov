import 'reflect-metadata';

import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import { AppModule } from '#modules/app.module.js';
import type { ProductList, ProductView } from '#modules/products/products.dto.js';

import { configureApp } from '../src/app.setup.js';
import { prepareTestDatabase } from './test-database.js';

describe('products API', () => {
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

  const guest = (query: string): Promise<Response> => fetch(`${baseUrl}/products?country=GB${query}`);

  it('lists priced products for a guest with all prices including VAT, ordered by name', async () => {
    const response = await guest('');

    assert.equal(response.status, 200);

    const body = (await response.json()) as ProductList;

    assert.equal(body.skip, 0);
    assert.equal(body.limit, 20);
    assert.equal(body.total, 10);
    assert.equal(body.country, 'GB');
    assert.equal(body.vatRatePercentage, 20);
    assert.equal(body.items[0].id, 'P008');
    assert.ok(!body.items.some((item) => item.id === 'P006'));
    assert.deepEqual(
      body.items.find((item) => item.id === 'P001'),
      {
        id: 'P001',
        name: 'Oak Dining Table',
        shortDescription: 'Solid oak table for six',
        category: 'furniture',
        available: true,
        availableQuantity: 50,
        prices: [
          { currency: 'GBP', priceMinor: 45000, priceWithVatMinor: 54000 },
          { currency: 'EUR', priceMinor: 52000, priceWithVatMinor: 62400 },
        ],
      },
    );
  });

  it('paginates by skip and limit', async () => {
    const body = (await (await guest('&skip=4&limit=4')).json()) as ProductList;

    assert.equal(body.total, 10);
    assert.deepEqual(
      body.items.map((item) => item.id),
      ['P002', 'P004', 'P003', 'P001'],
    );
  });

  it('returns no items past the end', async () => {
    const body = (await (await guest('&skip=45&limit=5')).json()) as ProductList;

    assert.deepEqual(body.items, []);
    assert.equal(body.total, 10);
  });

  for (const query of [
    'skip=-1',
    'limit=0',
    'limit=101',
    'skip=abc',
    'limit=1.5',
    'unknown=1',
    'country=FR',
    'currency=USD',
  ]) {
    it(`rejects invalid query ${query}`, async () => {
      const response = await fetch(`${baseUrl}/products?country=GB&${query}`);

      assert.equal(response.status, 400);
    });
  }

  it('requires a country from a guest', async () => {
    const response = await fetch(`${baseUrl}/products`);

    assert.equal(response.status, 400);
  });

  it('returns the product view, 404 for an unknown product and for one without a price', async () => {
    const product = (await (await fetch(`${baseUrl}/products/P008?country=IE&currency=EUR`)).json()) as ProductView;

    assert.equal(product.available, false);
    assert.deepEqual(product.prices, [{ currency: 'EUR', priceMinor: 37000, priceWithVatMinor: 45510 }]);
    assert.equal((await fetch(`${baseUrl}/products/P999?country=GB`)).status, 404);
    assert.equal((await fetch(`${baseUrl}/products/P006?country=GB`)).status, 404);
  });

  it('documents the endpoints in OpenAPI', async () => {
    const response = await fetch(`${baseUrl}/docs-json`);

    assert.equal(response.status, 200);

    const document = (await response.json()) as { paths: Record<string, unknown> };

    assert.ok(document.paths['/api/products']);
    assert.ok(document.paths['/api/products/categories']);
    assert.ok(document.paths['/api/products/{productId}']);
  });
});
