import type { ProductList } from '#common/api/api-types.ts';

export function toNextSkip({ items, skip, total }: ProductList): number | undefined {
  const nextSkip = skip + items.length;

  return items.length > 0 && nextSkip < total ? nextSkip : undefined;
}
