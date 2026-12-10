import type { DataSourceOptions } from 'typeorm';

import { ENTITIES } from '#common/entities/index.js';
import { getRequiredEnv } from '#config/env.js';

import { MIGRATIONS } from './migrations/index.js';

export function getDataSourceOptions(url = getRequiredEnv('DATABASE_URL')): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: ENTITIES,
    migrations: MIGRATIONS,
    migrationsTableName: 'migrations',
    synchronize: false,
  };
}
