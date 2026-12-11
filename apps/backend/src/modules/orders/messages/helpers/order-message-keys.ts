import { randomUUID } from 'node:crypto';

export function getOrderCreatedMessageKey(orderId: string): string {
  return `order:${orderId}:created`;
}

export function getOrderCanceledMessageKey(orderId: string): string {
  return `order:${orderId}:canceled`;
}

export function getOrderExpiredMessageKey(orderId: string): string {
  return `order:${orderId}:expired`;
}

export function getOrderRefundedMessageKey(orderId: string): string {
  return `order:${orderId}:refunded`;
}

export function getPaymentRefundedMessageKey(paymentId: string): string {
  return `payment:${paymentId}:refunded`;
}

export function getOrderPaidMessageKey(orderId: string): string {
  return `order:${orderId}:paid`;
}

export function getOrderStatementMessageKey(orderId: string): string {
  return `order:${orderId}:statement:${randomUUID()}`;
}

export function getOrderMessageKeys(orderId: string, paymentIds: string[]): string[] {
  return [
    getOrderCreatedMessageKey(orderId),
    getOrderCanceledMessageKey(orderId),
    getOrderExpiredMessageKey(orderId),
    getOrderPaidMessageKey(orderId),
    getOrderRefundedMessageKey(orderId),
    ...paymentIds.map((paymentId) => getPaymentRefundedMessageKey(paymentId)),
  ];
}
