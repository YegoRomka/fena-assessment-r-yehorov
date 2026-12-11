export const FakePaymentStatus = {
  Pending: 'pending',
  Succeeded: 'succeeded',
  Failed: 'failed',
  Canceled: 'canceled',
} as const;

export const FakeRefundStatus = {
  Pending: 'pending',
  Succeeded: 'succeeded',
  Failed: 'failed',
} as const;

export const FakeCreateFailure = {
  None: 'none',
  Error: 'error',
  LostResponse: 'lost_response',
  Rejected: 'rejected',
} as const;

export const FakeProviderErrorCode = {
  ResourceMissing: 'resource_missing',
  PaymentNotCancelable: 'payment_not_cancelable',
  PaymentNotRefundable: 'payment_not_refundable',
  RequestRejected: 'request_rejected',
  ProviderUnavailable: 'provider_unavailable',
  FakeFailure: 'fake_failure',
} as const;

export const FAKE_PAYMENT_ID_PREFIX = 'pay_';

export const FAKE_REFUND_ID_PREFIX = 're_';

export const FAKE_CHECKOUT_BASE_URL = 'https://checkout.test';

export const FAKE_PAYMENTS_PATH = '/v1/payments';

export const FAKE_PAYMENT_PATH_PATTERN = /^\/v1\/payments\/([^/]+)(\/cancel)?$/;

export const FAKE_CANCEL_PATH_SUFFIX = '/cancel';

export const FAKE_REFUNDS_PATH = '/v1/refunds';

export const FAKE_REFUND_PATH_PATTERN = /^\/v1\/refunds\/([^/]+)$/;

export const FAKE_PROVIDER_HOST = '127.0.0.1';

export const FAKE_PAYMENT_OBJECT = 'payment';

export const FAKE_REFUND_OBJECT = 'refund';

export const IDEMPOTENCY_KEY_HEADER = 'idempotency-key';

export const JSON_CONTENT_TYPE = 'application/json';
