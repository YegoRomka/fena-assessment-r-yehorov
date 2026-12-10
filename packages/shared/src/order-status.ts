// Order statuses and allowed transitions. Single source of truth for the API, workers and frontend.
export enum OrderStatus {
  New = 1,
  Paid = 2,
  Canceled = 3,
  Expired = 4,
  Refunded = 5,
}

export const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  [OrderStatus.New]: [OrderStatus.Canceled, OrderStatus.Paid, OrderStatus.Expired],
  [OrderStatus.Paid]: [OrderStatus.Refunded],
  [OrderStatus.Canceled]: [],
  [OrderStatus.Expired]: [],
  [OrderStatus.Refunded]: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function transitionSources(to: OrderStatus): OrderStatus[] {
  return Object.entries(ALLOWED_TRANSITIONS)
    .filter(([, targets]) => targets.includes(to))
    .map(([from]) => Number(from) as OrderStatus);
}
