import type { INestApplication } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import type { MockPaymentProviderName } from '#config/payments.js';
import type { OrderExpiryJob } from '#modules/orders/expiry/jobs/order-expiry.job.js';
import type { PaymentReconciliationJob } from '#modules/payments/jobs/payment-reconciliation.job.js';
import type { RefundReconciliationJob } from '#modules/payments/refunds/jobs/refund-reconciliation.job.js';

import type { FakePaymentProvider } from './fake-payment-provider.js';

export interface TestApp {
  app: INestApplication;
  baseUrl: string;
  dataSource: DataSource;
  paymentProviders: Record<MockPaymentProviderName, FakePaymentProvider>;
  paymentReconciliationJob: PaymentReconciliationJob;
  refundReconciliationJob: RefundReconciliationJob;
  orderExpiryJob: OrderExpiryJob;
  close(): Promise<void>;
}
