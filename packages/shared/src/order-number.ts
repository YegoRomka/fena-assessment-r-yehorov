const ORDER_NUMBER_GROUP_SEPARATOR = '\u00A0';

export function formatOrderNumber(orderNumber: number): string {
  return String(orderNumber).replace(/\B(?=(\d{3})+(?!\d))/g, ORDER_NUMBER_GROUP_SEPARATOR);
}
