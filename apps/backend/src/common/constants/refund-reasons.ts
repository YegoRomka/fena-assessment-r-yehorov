export const REFUND_REASON = {
  CustomerRequest: 'customer_request',
  OrderExpired: 'order_expired',
  OrderCanceled: 'order_canceled',
  DuplicatePayment: 'duplicate_payment',
  AmountMismatch: 'amount_mismatch',
} as const;

export const REFUND_REASONS = Object.values(REFUND_REASON);
