import type { INestApplication } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import type { MockPaymentProviderName } from '#config/payments.js';
import type { MessageSendingJob } from '#modules/messages/jobs/message-sending.job.js';
import type { OrderExpiryJob } from '#modules/orders/expiry/jobs/order-expiry.job.js';
import type { PaymentReconciliationJob } from '#modules/payments/jobs/payment-reconciliation.job.js';
import type { RefundReconciliationJob } from '#modules/payments/refunds/jobs/refund-reconciliation.job.js';

import type { FakeMailProvider } from '../fakes/fake-mail-provider.js';
import type { FakePaymentProvider } from '../fakes/fake-payment-provider.js';

export interface TestApp {
  app: INestApplication;
  baseUrl: string;
  dataSource: DataSource;
  paymentProviders: Record<MockPaymentProviderName, FakePaymentProvider>;
  mailProvider: FakeMailProvider;
  paymentReconciliationJob: PaymentReconciliationJob;
  refundReconciliationJob: RefundReconciliationJob;
  orderExpiryJob: OrderExpiryJob;
  messageSendingJob: MessageSendingJob;
  close(): Promise<void>;
}
