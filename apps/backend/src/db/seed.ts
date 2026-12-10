import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { DataSource } from 'typeorm';

import { findRepoRoot } from '#config/repo-root.js';

async function runSeedFile(dataSource: DataSource, fileName: string): Promise<void> {
  const seedSql = await readFile(join(findRepoRoot(), 'seed', fileName), 'utf8');

  await dataSource.transaction((manager) => manager.query(seedSql));
}

export async function seedReferenceData(dataSource: DataSource): Promise<void> {
  await runSeedFile(dataSource, '001_reference_data.sql');
}

export async function seedCatalogueProducts(dataSource: DataSource): Promise<void> {
  await runSeedFile(dataSource, '002_catalogue_products.sql');
}
