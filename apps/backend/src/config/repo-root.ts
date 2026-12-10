import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function findRepoRoot(startDir = process.cwd()): string {
  let currentDir = startDir;

  while (!existsSync(join(currentDir, 'pnpm-workspace.yaml'))) {
    const parentDir = dirname(currentDir);

    if (parentDir === currentDir) {
      throw new Error(`Repository root not found from ${startDir}`);
    }

    currentDir = parentDir;
  }

  return currentDir;
}
