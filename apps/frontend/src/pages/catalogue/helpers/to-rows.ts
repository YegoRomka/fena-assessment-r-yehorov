export function toRows<T>(items: T[], columnCount: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / columnCount) }, (_, index) =>
    items.slice(index * columnCount, (index + 1) * columnCount),
  );
}
