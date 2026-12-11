import { DataSource } from 'typeorm';

import { getRequiredEnv, loadEnvFile } from '#config/env.js';
import { getDataSourceOptions } from '#db/data-source.js';
import { seedReferenceData } from '#db/seed.js';

export async function prepareTestDatabase(): Promise<string> {
  loadEnvFile();

  const testDatabaseUrl = process.env.TEST_DATABASE_URL;
  const url = new URL(testDatabaseUrl || getRequiredEnv('DATABASE_URL'));

  if (!testDatabaseUrl) {
    url.pathname = `${url.pathname}_test`;
  }

  const databaseName = url.pathname.slice(1);

  const adminUrl = new URL(url);

  adminUrl.pathname = '/postgres';

  const admin = new DataSource({ type: 'postgres', url: adminUrl.toString() });

  await admin.initialize();
  try {
    await admin.query(`DROP DATABASE IF EXISTS "${databaseName}" WITH (FORCE)`);
    await admin.query(`CREATE DATABASE "${databaseName}"`);
  } finally {
    await admin.destroy();
  }

  const dataSource = new DataSource(getDataSourceOptions(url.toString()));

  await dataSource.initialize();
  try {
    await dataSource.runMigrations();
    await seedReferenceData(dataSource);
  } finally {
    await dataSource.destroy();
  }

  return url.toString();
}
