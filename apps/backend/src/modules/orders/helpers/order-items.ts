import { OrderItem } from '#common/entities/order-item.entity.js';
import type { ProductSnapshot, StockReservationLine } from '#modules/stock/stock.service.js';

export function toOrderItems(
  orderId: string,
  lines: StockReservationLine[],
  productSnapshots: Map<string, ProductSnapshot>,
): OrderItem[] {
  return lines.map((line) => {
    const productSnapshot = productSnapshots.get(line.productId);

    if (productSnapshot === undefined) {
      throw new Error(`No product snapshot for ${line.productId}`);
    }

    return Object.assign(new OrderItem(), {
      orderId,
      productId: line.productId,
      name: productSnapshot.name,
      category: productSnapshot.category,
      quantity: line.quantity,
      priceMinor: productSnapshot.priceMinor,
    });
  });
}
