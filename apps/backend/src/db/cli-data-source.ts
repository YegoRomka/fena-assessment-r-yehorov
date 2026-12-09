import { DataSource } from 'typeorm';

import { loadEnv } from '#config/env.js';

import { dataSourceOptions } from './data-source.js';

loadEnv();

export default new DataSource(dataSourceOptions());
