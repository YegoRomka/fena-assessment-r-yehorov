import type { CatalogueStatus } from '../catalogue.types.ts';

export function toCatalogueStatus(isPending: boolean, isError: boolean, itemCount: number): CatalogueStatus {
  if (isPending) {
    return 'loading';
  }

  if (isError) {
    return 'error';
  }

  return itemCount === 0 ? 'empty' : 'ready';
}
