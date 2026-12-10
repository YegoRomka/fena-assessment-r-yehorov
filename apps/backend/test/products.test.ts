import 'reflect-metadata';

import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import type { Product } from '#common/entities/product.entity.js';
import { AppModule } from '#modules/app.module.js';
import type { ProductPage } from '#modules/products/products.dto.js';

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

  it('lists products with id and name only, first page by default', async () => {
    const response = await fetch(`${baseUrl}/products`);

    assert.equal(response.status, 200);

    const body = (await response.json()) as ProductPage;

    assert.equal(body.page, 1);
    assert.equal(body.limit, 20);
    assert.equal(body.total, 11);
    assert.equal(body.items.length, 11);
    assert.deepEqual(body.items[0], { id: 'P001', name: 'Oak Dining Table' });
  });

  it('paginates by page and limit, ordered by id', async () => {
    const response = await fetch(`${baseUrl}/products?page=2&limit=5`);

    assert.equal(response.status, 200);

    const body = (await response.json()) as ProductPage;

    assert.equal(body.total, 11);
    assert.deepEqual(
      body.items.map((item) => item.id),
      ['P006', 'P007', 'P008', 'P009', 'P010'],
    );
  });

  it('returns an empty page past the end', async () => {
    const body = (await (await fetch(`${baseUrl}/products?page=10&limit=5`)).json()) as ProductPage;

    assert.deepEqual(body.items, []);
    assert.equal(body.total, 11);
  });

  for (const query of ['page=0', 'limit=0', 'limit=101', 'page=abc', 'limit=1.5', 'unknown=1']) {
    it(`rejects invalid query ${query}`, async () => {
      const response = await fetch(`${baseUrl}/products?${query}`);

      assert.equal(response.status, 400);
    });
  }

  it('returns the full product with prices as numbers', async () => {
    const response = await fetch(`${baseUrl}/products/P001`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      id: 'P001',
      name: 'Oak Dining Table',
      shortDescription: 'Solid oak table for six',
      inStock: 50,
      allowSellingWhenOutOfStock: false,
      category: 'furniture',
      gbpMinor: 45000,
      eurMinor: 52000,
    });
  });

  it('returns null for a missing price', async () => {
    const body = (await (await fetch(`${baseUrl}/products/P006`)).json()) as Product;

    assert.equal(body.gbpMinor, null);
    assert.equal(body.eurMinor, null);
  });

  it('documents both endpoints and the product schema in OpenAPI', async () => {
    const response = await fetch(`${baseUrl}/docs-json`);

    assert.equal(response.status, 200);

    const document = (await response.json()) as {
      paths: Record<string, unknown>;
      components: { schemas: Record<string, { properties: Record<string, unknown> }> };
    };

    assert.ok(document.paths['/api/products']);
    assert.ok(document.paths['/api/products/{productId}']);
    assert.deepEqual(Object.keys(document.components.schemas.Product.properties).sort(), [
      'allowSellingWhenOutOfStock',
      'category',
      'eurMinor',
      'gbpMinor',
      'id',
      'inStock',
      'name',
      'shortDescription',
    ]);
  });

  it('returns 404 for an unknown product', async () => {
    const response = await fetch(`${baseUrl}/products/P999`);

    assert.equal(response.status, 404);
  });
});
