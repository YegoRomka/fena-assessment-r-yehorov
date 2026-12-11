import 'reflect-metadata';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { HttpStatus } from '@nestjs/common';
import { ErrorCode, OrderStatus, PaymentStatus, type ErrorResponse } from '@orders/shared';

import { FREE_PAYMENT_PROVIDER } from '#common/constants/free-payment-provider.js';
import { Message } from '#common/entities/message.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { PaymentProviderEvent } from '#common/entities/payment-provider-event.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { getOrderPaidMessageKey } from '#modules/orders/messages/helpers/order-message-keys.js';

import { FAKE_CHECKOUT_BASE_URL, FakePaymentStatus } from '../support/fake-payment-provider.constants.js';
import type { FakePaymentProvider } from '../support/fake-payment-provider.js';
import {
  cancelOrder,
  createOrder,
  readErrorCode,
  requestPayment,
  requestPaymentCancel,
  startPayment,
} from '../support/orders-api.js';
import { PaymentEventType } from '../support/payment-webhooks.constants.js';
import { sendSignedPaymentEvent } from '../support/payment-webhooks.js';
import { startTestApp } from '../support/test-app.js';
import type { TestApp } from '../support/test-app.types.js';
import {
  CARD_DECLINED_FAILURE_REASON,
  CUSTOMER_EMAIL,
  INVALID_STATUS_REASON,
  ORDER_ITEMS,
  PROVIDER,
  UNKNOWN_PROVIDER,
  UNSUCCESSFUL_EVENTS,
} from './d-e-payments.constants.js';

describe('D, E payments', () => {
  let testApp: TestApp;
  let provider: FakePaymentProvider;

  before(async () => {
    testApp = await startTestApp();
    provider = testApp.paymentProviders[PROVIDER];
  });

  after(async () => {
    await testApp?.close();
  });

  beforeEach(() => {
    provider.reset();
  });

  async function startOrderPayment(): Promise<{ orderId: string; paymentId: string }> {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);
    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);

    return { orderId: order.id, paymentId };
  }

  function findPayment(paymentId: string): Promise<Payment> {
    return testApp.dataSource.getRepository(Payment).findOneByOrFail({ id: paymentId });
  }

  async function findOrderStatus(orderId: string): Promise<OrderStatus> {
    return (await testApp.dataSource.getRepository(Order).findOneByOrFail({ id: orderId })).status;
  }

  function countPayments(orderId: string): Promise<number> {
    return testApp.dataSource.getRepository(Payment).countBy({ orderId });
  }

  async function assertNewPaymentAccepted(orderId: string, previousPaymentId: string): Promise<void> {
    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, orderId, PROVIDER);

    assert.notEqual(checkout.payment?.id, previousPaymentId);
    assert.equal(checkout.payment?.status, PaymentStatus.Pending);
  }

  it('D1, D10. a payment is created at the provider with its key, reference and the order total', async () => {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);
    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);

    const providerPayment = provider.findPaymentByIdempotencyKey(paymentId);

    assert.ok(providerPayment);
    assert.equal(checkout.payment?.status, PaymentStatus.Pending);
    assert.equal(providerPayment.merchantReference, paymentId);
    assert.equal(providerPayment.amountMinor, order.totals.totalMinor);
    assert.equal(providerPayment.currency, order.currency);
    assert.equal(checkout.checkoutUrl, `${FAKE_CHECKOUT_BASE_URL}/${providerPayment.id}`);
    assert.equal((await findPayment(paymentId)).providerPaymentId, providerPayment.id);
  });

  it('D2. a success webhook pays the order, queues the message and records the event', async () => {
    const { orderId, paymentId } = await startOrderPayment();

    provider.completePayment(paymentId, FakePaymentStatus.Succeeded);

    const response = await sendSignedPaymentEvent(
      testApp.baseUrl,
      PROVIDER,
      PaymentEventType.Succeeded,
      provider.getPaymentByReference(paymentId),
    );

    assert.ok(response.ok);
    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Succeeded);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Paid);
    assert.equal(
      await testApp.dataSource.getRepository(Message).countBy({ idempotencyKey: getOrderPaidMessageKey(orderId) }),
      1,
    );
    assert.equal(await testApp.dataSource.getRepository(PaymentProviderEvent).countBy({ paymentId }), 1);
  });

  it('D3, D5. a failure or a cancel at the checkout keeps the order new for a new payment', async () => {
    for (const { eventType, providerStatus, paymentStatus } of UNSUCCESSFUL_EVENTS) {
      const { orderId, paymentId } = await startOrderPayment();

      provider.completePayment(paymentId, providerStatus, CARD_DECLINED_FAILURE_REASON);

      const response = await sendSignedPaymentEvent(
        testApp.baseUrl,
        PROVIDER,
        eventType,
        provider.getPaymentByReference(paymentId),
      );

      assert.ok(response.ok, eventType);
      assert.equal((await findPayment(paymentId)).status, paymentStatus, eventType);
      assert.equal(await findOrderStatus(orderId), OrderStatus.New, eventType);
      await assertNewPaymentAccepted(orderId, paymentId);
    }
  });

  it('D11. the customer cancels a pending payment through the API', async () => {
    const { orderId, paymentId } = await startOrderPayment();
    const response = await requestPaymentCancel(testApp.baseUrl, CUSTOMER_EMAIL, orderId, paymentId);

    assert.ok(response.ok);
    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Canceled);
    assert.equal(provider.getPaymentByReference(paymentId).status, FakePaymentStatus.Canceled);
    assert.equal(await findOrderStatus(orderId), OrderStatus.New);
    await assertNewPaymentAccepted(orderId, paymentId);
  });

  it('E1. a payment of an order that is not new is rejected', async () => {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);

    await cancelOrder(testApp.baseUrl, CUSTOMER_EMAIL, order.id);

    const response = await requestPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);
    const body = (await response.json()) as ErrorResponse & { details: { reason: string } };

    assert.equal(body.code, ErrorCode.OrderNotPayable);
    assert.equal(body.details.reason, INVALID_STATUS_REASON);
    assert.equal(await countPayments(order.id), 0);
  });

  it('E11, E12. an unknown provider and `free` for a paid order are rejected without a payment', async () => {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);

    for (const providerName of [UNKNOWN_PROVIDER, FREE_PAYMENT_PROVIDER]) {
      const response = await requestPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, providerName);

      assert.equal(response.status, HttpStatus.BAD_REQUEST, providerName);
      assert.equal(await readErrorCode(response), ErrorCode.ValidationFailed, providerName);
    }

    assert.equal(await countPayments(order.id), 0);
  });

  it('E14. a payment of another order cannot be canceled through this order', async () => {
    const { paymentId } = await startOrderPayment();
    const otherOrder = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);
    const response = await requestPaymentCancel(testApp.baseUrl, CUSTOMER_EMAIL, otherOrder.id, paymentId);

    assert.equal(await readErrorCode(response), ErrorCode.PaymentNotFound);
    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Pending);
  });
});
