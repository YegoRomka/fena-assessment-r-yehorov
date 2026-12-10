import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { DataSource } from 'typeorm';

import { findRepoRoot } from '#config/repo-root.js';

export async function seedReferenceData(dataSource: DataSource): Promise<void> {
  const seedSql = await readFile(join(findRepoRoot(), 'seed', '001_reference_data.sql'), 'utf8');

  await dataSource.transaction((manager) => manager.query(seedSql));
}
