import 'reflect-metadata';

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, describe, it } from 'node:test';
import { OrderStatus, PaymentStatus } from '@orders/shared';

import { Message } from '#common/entities/message.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { PaymentProviderEvent } from '#common/entities/payment-provider-event.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { Refund } from '#common/entities/refund.entity.js';

import type { FakePayment } from '../support/fake-payment-provider.types.js';
import { createOrder, startPayment } from '../support/orders-api.js';
import { buildPaymentEventBody, postWebhook, signWebhookBody } from '../support/payment-webhooks.js';
import { FAKE_WEBHOOK_SECRET } from '../support/test-app.constants.js';
import { startTestApp } from '../support/test-app.js';
import type { TestApp } from '../support/test-app.types.js';

const CUSTOMER_EMAIL = 'alice@example.com';
const PROVIDER = 'mock_a';
const SIGNATURE_TOLERANCE_SECONDS = 300;

describe('01 webhook edge cases', () => {
  let testApp: TestApp;

  before(async () => {
    testApp = await startTestApp();
  });

  after(async () => {
    await testApp?.close();
  });

  beforeEach(() => {
    testApp.paymentProviders.mock_a.reset();
  });

  async function createPendingPayment(): Promise<{ orderId: string; paymentId: string; providerPayment: FakePayment }> {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, [{ productId: 'P001', quantity: 1 }]);
    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);

    return {
      orderId: order.id,
      paymentId,
      providerPayment: testApp.paymentProviders.mock_a.getPaymentByReference(paymentId),
    };
  }

  function sendSignedWebhook(body: string): Promise<Response> {
    return postWebhook(testApp.baseUrl, PROVIDER, body, signWebhookBody(body, FAKE_WEBHOOK_SECRET));
  }

  function findPayment(paymentId: string): Promise<Payment> {
    return testApp.dataSource.getRepository(Payment).findOneByOrFail({ id: paymentId });
  }

  async function findOrderStatus(orderId: string): Promise<OrderStatus> {
    const order = await testApp.dataSource.getRepository(Order).findOneByOrFail({ id: orderId });

    return order.status;
  }

  function countEvents(paymentId?: string): Promise<number> {
    return testApp.dataSource.getRepository(PaymentProviderEvent).countBy(paymentId ? { paymentId } : {});
  }

  function findRefunds(paymentId: string): Promise<Refund[]> {
    return testApp.dataSource.getRepository(Refund).findBy({ paymentId });
  }

  function countPaidMessages(orderId: string): Promise<number> {
    return testApp.dataSource.getRepository(Message).countBy({ idempotencyKey: `order:${orderId}:paid` });
  }

  it('1. rejects a webhook for an unknown provider', async () => {
    const { providerPayment } = await createPendingPayment();
    const body = buildPaymentEventBody('payment.succeeded', { ...providerPayment, status: 'succeeded' });
    const response = await postWebhook(testApp.baseUrl, 'unknown', body, signWebhookBody(body, FAKE_WEBHOOK_SECRET));

    assert.equal(response.status, 404);
    assert.equal(((await response.json()) as { code: string }).code, 'NOT_FOUND');
  });

  it('2. rejects a webhook without a valid signature and changes nothing', async () => {
    const { paymentId, providerPayment } = await createPendingPayment();
    const body = buildPaymentEventBody('payment.succeeded', { ...providerPayment, status: 'succeeded' });
    const staleTimestamp = Math.floor(Date.now() / 1000) - SIGNATURE_TOLERANCE_SECONDS - 60;
    const invalidSignatures: [string, string | null, string][] = [
      ['missing', null, body],
      ['malformed', 'not-a-signature', body],
      ['wrong secret', signWebhookBody(body, 'another-secret'), body],
      ['changed body', signWebhookBody(body, FAKE_WEBHOOK_SECRET), body.replace('succeeded', 'failed')],
      ['too old', signWebhookBody(body, FAKE_WEBHOOK_SECRET, staleTimestamp), body],
    ];

    for (const [label, signature, sentBody] of invalidSignatures) {
      const response = await postWebhook(testApp.baseUrl, PROVIDER, sentBody, signature);

      assert.equal(response.status, 400, label);
      assert.equal(((await response.json()) as { code: string }).code, 'INVALID_WEBHOOK_SIGNATURE', label);
    }

    assert.equal(await countEvents(paymentId), 0);
    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Pending);
  });

  it('3. rejects a signed body that is not JSON or has no data', async () => {
    const eventsBefore = await countEvents();

    for (const body of ['{not json', JSON.stringify({ id: `evt_${randomUUID()}`, type: 'payment.succeeded' })]) {
      const response = await sendSignedWebhook(body);

      assert.equal(response.status, 400, body);
    }

    assert.equal(await countEvents(), eventsBefore);
  });

  it('4. ignores an event of an unsupported type', async () => {
    const { paymentId, providerPayment } = await createPendingPayment();
    const response = await sendSignedWebhook(buildPaymentEventBody('payment.disputed', providerPayment));

    assert.equal(response.status, 200);
    assert.equal(await countEvents(paymentId), 0);
    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Pending);
  });

  it('5. acknowledges an event for an unknown merchant reference and stores nothing', async () => {
    const { providerPayment } = await createPendingPayment();
    const eventsBefore = await countEvents();

    for (const merchantReference of [randomUUID(), 'not-a-uuid']) {
      const body = buildPaymentEventBody('payment.succeeded', {
        ...providerPayment,
        status: 'succeeded',
        merchantReference,
      });
      const response = await sendSignedWebhook(body);

      assert.equal(response.status, 200, merchantReference);
    }

    assert.equal(await countEvents(), eventsBefore);
  });

  it('6–8. applies a success once and keeps it against a repeat and a later failure', async () => {
    const { orderId, paymentId, providerPayment } = await createPendingPayment();
    const succeededBody = buildPaymentEventBody('payment.succeeded', { ...providerPayment, status: 'succeeded' });

    assert.equal((await sendSignedWebhook(succeededBody)).status, 200);
    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Succeeded);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Paid);
    assert.equal(await countEvents(paymentId), 1);
    assert.equal(await countPaidMessages(orderId), 1);

    assert.equal((await sendSignedWebhook(succeededBody)).status, 200);
    assert.equal(await countEvents(paymentId), 1);
    assert.equal(await countPaidMessages(orderId), 1);

    const failedBody = buildPaymentEventBody('payment.failed', {
      ...providerPayment,
      status: 'failed',
      failureReason: 'card_declined',
    });

    assert.equal((await sendSignedWebhook(failedBody)).status, 200);
    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Succeeded);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Paid);
  });

  it('9. keeps the order new and refunds a success with a different amount', async () => {
    const { orderId, paymentId, providerPayment } = await createPendingPayment();
    const chargedAmount = providerPayment.amountMinor + 1;
    const body = buildPaymentEventBody('payment.succeeded', {
      ...providerPayment,
      status: 'succeeded',
      amountMinor: chargedAmount,
    });

    assert.equal((await sendSignedWebhook(body)).status, 200);

    const payment = await findPayment(paymentId);
    const refunds = await findRefunds(paymentId);

    assert.equal(payment.status, PaymentStatus.Succeeded);
    assert.equal(payment.amountMinor, chargedAmount);
    assert.equal(await findOrderStatus(orderId), OrderStatus.New);
    assert.deepEqual(
      refunds.map((refund) => refund.reason),
      ['amount_mismatch'],
    );
    assert.equal(await countPaidMessages(orderId), 0);
  });

  it('10. keeps the order new and refunds a success in another currency', async () => {
    const { orderId, paymentId, providerPayment } = await createPendingPayment();
    const body = buildPaymentEventBody('payment.succeeded', {
      ...providerPayment,
      status: 'succeeded',
      currency: 'EUR',
    });

    assert.equal((await sendSignedWebhook(body)).status, 200);

    const payment = await findPayment(paymentId);
    const refunds = await findRefunds(paymentId);

    assert.equal(payment.status, PaymentStatus.Succeeded);
    assert.equal(payment.currency, 'EUR');
    assert.equal(await findOrderStatus(orderId), OrderStatus.New);
    assert.deepEqual(
      refunds.map((refund) => refund.reason),
      ['amount_mismatch'],
    );
  });

  it('11. applies a failure with a different amount without storing the amount', async () => {
    const { orderId, paymentId, providerPayment } = await createPendingPayment();
    const body = buildPaymentEventBody('payment.failed', {
      ...providerPayment,
      status: 'failed',
      amountMinor: providerPayment.amountMinor + 1,
      failureReason: 'card_declined',
    });

    assert.equal((await sendSignedWebhook(body)).status, 200);

    const payment = await findPayment(paymentId);

    assert.equal(payment.status, PaymentStatus.Failed);
    assert.equal(payment.amountMinor, providerPayment.amountMinor);
    assert.equal(await findOrderStatus(orderId), OrderStatus.New);
    assert.deepEqual(await findRefunds(paymentId), []);
  });

  it('12. ignores a success with another provider payment id', async () => {
    const { orderId, paymentId, providerPayment } = await createPendingPayment();
    const body = buildPaymentEventBody('payment.succeeded', {
      ...providerPayment,
      status: 'succeeded',
      id: `pay_${randomUUID()}`,
    });

    assert.equal((await sendSignedWebhook(body)).status, 200);

    const payment = await findPayment(paymentId);

    assert.equal(payment.status, PaymentStatus.Pending);
    assert.equal(payment.providerPaymentId, providerPayment.id);
    assert.equal(await findOrderStatus(orderId), OrderStatus.New);
  });

  it('13. keeps a success that arrives before the create response', async () => {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, [{ productId: 'P001', quantity: 1 }]);

    testApp.paymentProviders.mock_a.beforeCreateResponse = async (providerPayment) => {
      const body = buildPaymentEventBody('payment.succeeded', { ...providerPayment, status: 'succeeded' });
      const response = await sendSignedWebhook(body);

      assert.equal(response.status, 200);
    };

    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);
    assert.equal(checkout.checkoutUrl, null);
    assert.equal(checkout.payment?.status, PaymentStatus.Succeeded);

    const payment = await findPayment(paymentId);

    assert.equal(payment.status, PaymentStatus.Succeeded);
    assert.equal(payment.providerPaymentId, testApp.paymentProviders.mock_a.getPaymentByReference(paymentId).id);
    assert.equal(await findOrderStatus(order.id), OrderStatus.Paid);
  });
});
