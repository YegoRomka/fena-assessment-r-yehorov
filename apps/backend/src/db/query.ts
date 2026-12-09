import type { EntityManager } from 'typeorm';

export async function queryRows<T>(manager: EntityManager, sql: string, params: unknown[]): Promise<T[]> {
  const runner = manager.queryRunner;
  if (!runner) {
    throw new Error('queryRows must run inside a transaction');
  }

  const result = await runner.query(sql, params, true);

  return result.records as T[];
}
