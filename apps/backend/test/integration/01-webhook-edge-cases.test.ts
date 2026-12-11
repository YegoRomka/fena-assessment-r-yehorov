import 'reflect-metadata';

import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, beforeEach, describe, it } from 'node:test';
import { HttpStatus } from '@nestjs/common';
import { OrderStatus, PaymentStatus } from '@orders/shared';

import { REFUND_REASON } from '#common/constants/refund-reasons.js';
import { Message } from '#common/entities/message.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { PaymentProviderEvent } from '#common/entities/payment-provider-event.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { Refund } from '#common/entities/refund.entity.js';
import { getOrderPaidMessageKey } from '#modules/orders/messages/helpers/order-message-keys.js';

import { createOrder, startPayment } from '../support/api/orders-api.js';
import { PaymentEventType } from '../support/api/payment-webhooks.constants.js';
import { buildPaymentEventBody, postWebhook, signWebhookBody } from '../support/api/payment-webhooks.js';
import { FAKE_WEBHOOK_SECRET } from '../support/app/test-app.constants.js';
import { startTestApp } from '../support/app/test-app.js';
import type { TestApp } from '../support/app/test-app.types.js';
import { FAKE_PAYMENT_ID_PREFIX, FakePaymentStatus } from '../support/fakes/fake-payment-provider.constants.js';
import type { FakePayment } from '../support/fakes/fake-payment-provider.types.js';
import {
  AMOUNT_DIFFERENCE_MINOR,
  CARD_DECLINED_FAILURE_REASON,
  CUSTOMER_EMAIL,
  MALFORMED_MERCHANT_REFERENCE,
  ORDER_ITEMS,
  OTHER_CURRENCY,
  PROVIDER,
} from './01-webhook-edge-cases.constants.js';

describe('01 webhook edge cases', () => {
  let testApp: TestApp;

  before(async () => {
    testApp = await startTestApp();
  });

  after(async () => {
    await testApp?.close();
  });

  beforeEach(() => {
    testApp.paymentProviders[PROVIDER].reset();
  });

  async function createPendingPayment(): Promise<{ orderId: string; paymentId: string; providerPayment: FakePayment }> {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);
    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);

    return {
      orderId: order.id,
      paymentId,
      providerPayment: testApp.paymentProviders[PROVIDER].getPaymentByReference(paymentId),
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
    return testApp.dataSource.getRepository(Message).countBy({ idempotencyKey: getOrderPaidMessageKey(orderId) });
  }

  it('1. acknowledges an event for an unknown merchant reference and stores nothing', async () => {
    const { providerPayment } = await createPendingPayment();
    const eventsBefore = await countEvents();

    for (const merchantReference of [randomUUID(), MALFORMED_MERCHANT_REFERENCE]) {
      const body = buildPaymentEventBody(PaymentEventType.Succeeded, {
        ...providerPayment,
        status: FakePaymentStatus.Succeeded,
        merchantReference,
      });
      const response = await sendSignedWebhook(body);

      assert.equal(response.status, HttpStatus.OK, merchantReference);
    }

    assert.equal(await countEvents(), eventsBefore);
  });

  it('2–4. applies a success once and keeps it against a repeat and a later failure', async () => {
    const { orderId, paymentId, providerPayment } = await createPendingPayment();
    const succeededBody = buildPaymentEventBody(PaymentEventType.Succeeded, {
      ...providerPayment,
      status: FakePaymentStatus.Succeeded,
    });

    assert.equal((await sendSignedWebhook(succeededBody)).status, HttpStatus.OK);
    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Succeeded);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Paid);
    assert.equal(await countEvents(paymentId), 1);
    assert.equal(await countPaidMessages(orderId), 1);

    assert.equal((await sendSignedWebhook(succeededBody)).status, HttpStatus.OK);
    assert.equal(await countEvents(paymentId), 1);
    assert.equal(await countPaidMessages(orderId), 1);

    const failedBody = buildPaymentEventBody(PaymentEventType.Failed, {
      ...providerPayment,
      status: FakePaymentStatus.Failed,
      failureReason: CARD_DECLINED_FAILURE_REASON,
    });

    assert.equal((await sendSignedWebhook(failedBody)).status, HttpStatus.OK);
    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Succeeded);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Paid);
  });

  it('5. keeps the order new and refunds a success with a different amount', async () => {
    const { orderId, paymentId, providerPayment } = await createPendingPayment();
    const chargedAmount = providerPayment.amountMinor + AMOUNT_DIFFERENCE_MINOR;
    const body = buildPaymentEventBody(PaymentEventType.Succeeded, {
      ...providerPayment,
      status: FakePaymentStatus.Succeeded,
      amountMinor: chargedAmount,
    });

    assert.equal((await sendSignedWebhook(body)).status, HttpStatus.OK);

    const payment = await findPayment(paymentId);
    const refunds = await findRefunds(paymentId);

    assert.equal(payment.status, PaymentStatus.Succeeded);
    assert.equal(payment.amountMinor, chargedAmount);
    assert.equal(await findOrderStatus(orderId), OrderStatus.New);
    assert.deepEqual(
      refunds.map((refund) => refund.reason),
      [REFUND_REASON.AmountMismatch],
    );
    assert.equal(await countPaidMessages(orderId), 0);
  });

  it('6. keeps the order new and refunds a success in another currency', async () => {
    const { orderId, paymentId, providerPayment } = await createPendingPayment();
    const body = buildPaymentEventBody(PaymentEventType.Succeeded, {
      ...providerPayment,
      status: FakePaymentStatus.Succeeded,
      currency: OTHER_CURRENCY,
    });

    assert.equal((await sendSignedWebhook(body)).status, HttpStatus.OK);

    const payment = await findPayment(paymentId);
    const refunds = await findRefunds(paymentId);

    assert.equal(payment.status, PaymentStatus.Succeeded);
    assert.equal(payment.currency, OTHER_CURRENCY);
    assert.equal(await findOrderStatus(orderId), OrderStatus.New);
    assert.deepEqual(
      refunds.map((refund) => refund.reason),
      [REFUND_REASON.AmountMismatch],
    );
  });

  it('7. applies a failure with a different amount without storing the amount', async () => {
    const { orderId, paymentId, providerPayment } = await createPendingPayment();
    const body = buildPaymentEventBody(PaymentEventType.Failed, {
      ...providerPayment,
      status: FakePaymentStatus.Failed,
      amountMinor: providerPayment.amountMinor + AMOUNT_DIFFERENCE_MINOR,
      failureReason: CARD_DECLINED_FAILURE_REASON,
    });

    assert.equal((await sendSignedWebhook(body)).status, HttpStatus.OK);

    const payment = await findPayment(paymentId);

    assert.equal(payment.status, PaymentStatus.Failed);
    assert.equal(payment.amountMinor, providerPayment.amountMinor);
    assert.equal(await findOrderStatus(orderId), OrderStatus.New);
    assert.deepEqual(await findRefunds(paymentId), []);
  });

  it('8. ignores a success with another provider payment id', async () => {
    const { orderId, paymentId, providerPayment } = await createPendingPayment();
    const body = buildPaymentEventBody(PaymentEventType.Succeeded, {
      ...providerPayment,
      status: FakePaymentStatus.Succeeded,
      id: `${FAKE_PAYMENT_ID_PREFIX}${randomUUID()}`,
    });

    assert.equal((await sendSignedWebhook(body)).status, HttpStatus.OK);

    const payment = await findPayment(paymentId);

    assert.equal(payment.status, PaymentStatus.Pending);
    assert.equal(payment.providerPaymentId, providerPayment.id);
    assert.equal(await findOrderStatus(orderId), OrderStatus.New);
  });

  it('9. keeps a success that arrives before the create response', async () => {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);

    testApp.paymentProviders[PROVIDER].beforeCreateResponse = async (providerPayment) => {
      const body = buildPaymentEventBody(PaymentEventType.Succeeded, {
        ...providerPayment,
        status: FakePaymentStatus.Succeeded,
      });
      const response = await sendSignedWebhook(body);

      assert.equal(response.status, HttpStatus.OK);
    };

    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);
    assert.equal(checkout.checkoutUrl, null);
    assert.equal(checkout.payment?.status, PaymentStatus.Succeeded);

    const payment = await findPayment(paymentId);

    assert.equal(payment.status, PaymentStatus.Succeeded);
    assert.equal(payment.providerPaymentId, testApp.paymentProviders[PROVIDER].getPaymentByReference(paymentId).id);
    assert.equal(await findOrderStatus(order.id), OrderStatus.Paid);
  });
});
