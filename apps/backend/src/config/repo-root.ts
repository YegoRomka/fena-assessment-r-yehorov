import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function findRepoRoot(start = process.cwd()): string {
  let dir = start;
  while (!existsSync(join(dir, 'pnpm-workspace.yaml'))) {
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error(`Repository root not found from ${start}`);
    }

    dir = parent;
  }

  return dir;
}
