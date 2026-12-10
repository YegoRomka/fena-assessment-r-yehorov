import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import openapiTS, { astToString, COMMENT_HEADER } from 'openapi-typescript';

const envFile = new URL('../../../.env', import.meta.url);
const outputFile = new URL('../src/common/api/schema.ts', import.meta.url);

if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const apiUrl = process.env.API_URL?.replace(/\/+$/, '');

if (!apiUrl) {
  throw new Error('Environment variable API_URL is not set');
}

const ast = await openapiTS(new URL(`${apiUrl}/api/docs-json`));

await writeFile(outputFile, `${COMMENT_HEADER}${astToString(ast)}`);
