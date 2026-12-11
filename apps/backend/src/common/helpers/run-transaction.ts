import type { DataSource, EntityManager } from 'typeorm';

import { FailureAfterCommit } from '#common/errors/failure-after-commit.js';

export function failAfterCommit(error: Error): FailureAfterCommit {
  return new FailureAfterCommit(error);
}

export async function runTransaction<T>(
  dataSource: DataSource,
  work: (manager: EntityManager) => Promise<T | FailureAfterCommit>,
): Promise<T> {
  const result = await dataSource.transaction(work);

  if (result instanceof FailureAfterCommit) {
    throw result.error;
  }

  return result;
}
