export function sortByProductId<T extends { productId: string }>(lines: T[]): T[] {
  return [...lines].sort((a, b) => (a.productId < b.productId ? -1 : 1));
}
