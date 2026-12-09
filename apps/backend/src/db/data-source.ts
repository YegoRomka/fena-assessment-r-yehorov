import type { DataSourceOptions } from 'typeorm';

import { ENTITIES } from '#common/entities/index.js';
import { requireEnv } from '#config/env.js';

import { MIGRATIONS } from './migrations/index.js';

export function dataSourceOptions(url = requireEnv('DATABASE_URL')): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: ENTITIES,
    migrations: MIGRATIONS,
    migrationsTableName: 'migrations',
    synchronize: false,
  };
}
