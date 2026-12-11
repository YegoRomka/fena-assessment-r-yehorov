export const ErrorCode = {
  ValidationFailed: 'VALIDATION_FAILED',
  CustomerEmailRequired: 'CUSTOMER_EMAIL_REQUIRED',
  CustomerNotFound: 'CUSTOMER_NOT_FOUND',
  ProductNotFound: 'PRODUCT_NOT_FOUND',
  ProductPriceUnavailable: 'PRODUCT_PRICE_UNAVAILABLE',
  InsufficientStock: 'INSUFFICIENT_STOCK',
  CouponNotFound: 'COUPON_NOT_FOUND',
  CouponAlreadyUsed: 'COUPON_ALREADY_USED',
  OrderNotFound: 'ORDER_NOT_FOUND',
  OrderNotEditable: 'ORDER_NOT_EDITABLE',
  InvalidStatusTransition: 'INVALID_STATUS_TRANSITION',
  OrderNotPayable: 'ORDER_NOT_PAYABLE',
  OrderNotRefundable: 'ORDER_NOT_REFUNDABLE',
  PaymentNotFound: 'PAYMENT_NOT_FOUND',
  PaymentNotCancelable: 'PAYMENT_NOT_CANCELABLE',
  RefundInProgress: 'REFUND_IN_PROGRESS',
  PaymentProviderUnavailable: 'PAYMENT_PROVIDER_UNAVAILABLE',
  InvalidWebhookSignature: 'INVALID_WEBHOOK_SIGNATURE',
  ServiceNotReady: 'SERVICE_NOT_READY',
  NotFound: 'NOT_FOUND',
  InternalError: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export interface ErrorResponse {
  code: ErrorCode;
  message: string;
  details?: unknown;
}
