import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';

import { MOCK_PAYMENT_PROVIDERS, type MockPaymentProviderName } from '#config/payments.js';
import { AppModule } from '#modules/app.module.js';
import { MessageSendingJob } from '#modules/messages/jobs/message-sending.job.js';
import { MockMailProvider } from '#modules/messages/providers/mock-mail.provider.js';
import { OrderExpiryJob } from '#modules/orders/expiry/jobs/order-expiry.job.js';
import { PaymentReconciliationJob } from '#modules/payments/jobs/payment-reconciliation.job.js';
import { PaymentsService } from '#modules/payments/payments.service.js';
import { RefundReconciliationJob } from '#modules/payments/refunds/jobs/refund-reconciliation.job.js';
import { RefundsService } from '#modules/payments/refunds/refunds.service.js';

import { API_PREFIX, configureApp } from '../../../src/app.setup.js';
import { FakeMailProvider } from '../fakes/fake-mail-provider.js';
import { FakePaymentProvider } from '../fakes/fake-payment-provider.js';
import { FAKE_PROVIDER_API_KEY, FAKE_WEBHOOK_SECRET, TEST_APP_HOST } from './test-app.constants.js';
import type { TestApp } from './test-app.types.js';
import { prepareTestDatabase } from './test-database.js';

export async function startTestApp(): Promise<TestApp> {
  const databaseUrl = await prepareTestDatabase();
  const paymentProviders = Object.fromEntries(
    MOCK_PAYMENT_PROVIDERS.map((name) => [name, new FakePaymentProvider(name)]),
  ) as Record<MockPaymentProviderName, FakePaymentProvider>;

  for (const name of MOCK_PAYMENT_PROVIDERS) {
    const prefix = `PAYMENT_${name.toUpperCase()}_`;

    process.env[`${prefix}URL`] = await paymentProviders[name].start();
    process.env[`${prefix}API_KEY`] = FAKE_PROVIDER_API_KEY;
    process.env[`${prefix}WEBHOOK_SECRET`] = FAKE_WEBHOOK_SECRET;
  }

  const mailProvider = new FakeMailProvider();

  process.env.MAIL_MOCK_URL = await mailProvider.start();
  process.env.MAIL_MOCK_API_KEY = FAKE_PROVIDER_API_KEY;
  process.env.DATABASE_URL = databaseUrl;

  const app = await NestFactory.create(AppModule.forRoot(), { logger: false, rawBody: true });

  configureApp(app);
  await app.listen(0);

  const address = (app.getHttpServer() as Server).address() as AddressInfo;
  const dataSource = app.get(DataSource);

  return {
    app,
    baseUrl: `http://${TEST_APP_HOST}:${address.port}/${API_PREFIX}`,
    dataSource,
    paymentProviders,
    mailProvider,
    paymentReconciliationJob: new PaymentReconciliationJob(dataSource, app.get(PaymentsService)),
    refundReconciliationJob: new RefundReconciliationJob(dataSource, app.get(RefundsService)),
    orderExpiryJob: new OrderExpiryJob(dataSource),
    messageSendingJob: new MessageSendingJob(dataSource, new MockMailProvider()),
    close: async () => {
      await app.close();
      await Promise.all([...Object.values(paymentProviders).map((provider) => provider.stop()), mailProvider.stop()]);
    },
  };
}
