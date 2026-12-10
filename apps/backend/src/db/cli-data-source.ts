import { DataSource } from 'typeorm';

import { loadEnvFile } from '#config/env.js';

import { getDataSourceOptions } from './data-source.js';

loadEnvFile();

export default new DataSource(getDataSourceOptions());
