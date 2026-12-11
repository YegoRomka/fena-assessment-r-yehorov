import 'reflect-metadata';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { HttpStatus } from '@nestjs/common';
import { ErrorCode, OrderStatus, PaymentStatus, type ErrorResponse } from '@orders/shared';

import { Message } from '#common/entities/message.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { Refund } from '#common/entities/refund.entity.js';
import { getOrderPaidMessageKey } from '#modules/orders/messages/helpers/order-message-keys.js';
import type { OrderDetails } from '#modules/orders/orders.dto.js';
import { REFUND_REASON_BY_ORDER_STATUS } from '#modules/payments/events/payment-events.constants.js';
import { PAYMENT_RECONCILIATION_LEASE_SECONDS } from '#modules/payments/jobs/payment-reconciliation.constants.js';

import { findSecondsUntilNextAttempt, makePaymentDue, moveOrderPastPaymentWindow } from '../support/database-time.js';
import { FakeCreateFailure, FakePaymentStatus } from '../support/fake-payment-provider.constants.js';
import type { FakePaymentProvider } from '../support/fake-payment-provider.js';
import { cancelOrder, createOrder, getOrder, requestPayment, startPayment } from '../support/orders-api.js';
import { startTestApp } from '../support/test-app.js';
import type { TestApp } from '../support/test-app.types.js';
import {
  CARD_DECLINED_FAILURE_REASON,
  CUSTOMER_EMAIL,
  LEASE_TOLERANCE_SECONDS,
  ORDER_ITEMS,
  PRIMARY_PROVIDER,
  PROVIDER_UNAVAILABLE_FAILURE_REASON,
  SECONDARY_PROVIDER,
  UNSUCCESSFUL_OUTCOMES,
} from './02-payment-reconciliation.constants.js';

describe('02 payment reconciliation', () => {
  let testApp: TestApp;
  let provider: FakePaymentProvider;

  before(async () => {
    testApp = await startTestApp();
    provider = testApp.paymentProviders[PRIMARY_PROVIDER];
  });

  after(async () => {
    await testApp?.close();
  });

  beforeEach(() => {
    for (const fakeProvider of Object.values(testApp.paymentProviders)) {
      fakeProvider.reset();
    }
  });

  function createTestOrder(): Promise<OrderDetails> {
    return createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);
  }

  async function createPendingPayment(): Promise<{ orderId: string; paymentId: string }> {
    const order = await createTestOrder();
    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PRIMARY_PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);

    return { orderId: order.id, paymentId };
  }

  async function insertUnsentPayment(order: OrderDetails): Promise<string> {
    const insertResult = await testApp.dataSource
      .createQueryBuilder()
      .insert()
      .into(Payment)
      .values({
        orderId: order.id,
        provider: PRIMARY_PROVIDER,
        providerPaymentId: null,
        status: PaymentStatus.Pending,
        amountMinor: order.totals.totalMinor,
        currency: order.currency,
        failureReason: null,
      })
      .returning(['id'])
      .updateEntity(false)
      .execute();
    const [{ id: paymentId }] = insertResult.raw as { id: string }[];

    await makePaymentDue(testApp.dataSource, paymentId);

    return paymentId;
  }

  async function runDuePaymentCheck(paymentId: string): Promise<void> {
    await makePaymentDue(testApp.dataSource, paymentId);
    await testApp.paymentReconciliationJob.reconcileDuePayments();
  }

  function findPayment(paymentId: string): Promise<Payment> {
    return testApp.dataSource.getRepository(Payment).findOneByOrFail({ id: paymentId });
  }

  async function findOrderStatus(orderId: string): Promise<OrderStatus> {
    const order = await testApp.dataSource.getRepository(Order).findOneByOrFail({ id: orderId });

    return order.status;
  }

  it('1. applies a success the webhook did not deliver', async () => {
    const { orderId, paymentId } = await createPendingPayment();

    provider.completePayment(paymentId, FakePaymentStatus.Succeeded);
    await runDuePaymentCheck(paymentId);

    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Succeeded);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Paid);
    assert.equal(
      await testApp.dataSource.getRepository(Message).countBy({ idempotencyKey: getOrderPaidMessageKey(orderId) }),
      1,
    );
  });

  it('2. applies a failure or a cancel the webhook did not deliver and lets the customer pay again', async () => {
    for (const { providerStatus, paymentStatus } of UNSUCCESSFUL_OUTCOMES) {
      const { orderId, paymentId } = await createPendingPayment();

      provider.completePayment(paymentId, providerStatus, CARD_DECLINED_FAILURE_REASON);
      await runDuePaymentCheck(paymentId);

      assert.equal((await findPayment(paymentId)).status, paymentStatus, providerStatus);
      assert.equal(await findOrderStatus(orderId), OrderStatus.New, providerStatus);

      const nextCheckout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, orderId, PRIMARY_PROVIDER);

      assert.notEqual(nextCheckout.payment?.id, paymentId, providerStatus);
      assert.equal(nextCheckout.payment?.status, PaymentStatus.Pending, providerStatus);
    }
  });

  it('3. leases a payment still in checkout and does not take it again before the lease ends', async () => {
    const { paymentId } = await createPendingPayment();

    await runDuePaymentCheck(paymentId);

    const secondsUntilNextAttempt = await findSecondsUntilNextAttempt(testApp.dataSource, paymentId);

    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Pending);
    assert.ok(secondsUntilNextAttempt > PAYMENT_RECONCILIATION_LEASE_SECONDS - LEASE_TOLERANCE_SECONDS);
    assert.ok(secondsUntilNextAttempt <= PAYMENT_RECONCILIATION_LEASE_SECONDS);

    provider.completePayment(paymentId, FakePaymentStatus.Succeeded);
    await testApp.paymentReconciliationJob.reconcileDuePayments();

    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Pending);
  });

  it('4. does not check a payment before its first check is due', async () => {
    const { paymentId } = await createPendingPayment();

    provider.completePayment(paymentId, FakePaymentStatus.Succeeded);
    await testApp.paymentReconciliationJob.reconcileDuePayments();

    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Pending);
  });

  it('5. fails the payment when the provider is unreachable and lets another provider take it', async () => {
    const order = await createTestOrder();

    provider.createFailure = FakeCreateFailure.Error;

    const response = await requestPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PRIMARY_PROVIDER);
    const failedPayment = await testApp.dataSource.getRepository(Payment).findOneByOrFail({ orderId: order.id });

    assert.equal(response.status, HttpStatus.SERVICE_UNAVAILABLE);
    assert.equal(((await response.json()) as ErrorResponse).code, ErrorCode.PaymentProviderUnavailable);
    assert.equal(failedPayment.status, PaymentStatus.Failed);
    assert.equal(failedPayment.failureReason, PROVIDER_UNAVAILABLE_FAILURE_REASON);

    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, SECONDARY_PROVIDER);

    assert.equal(checkout.payment?.status, PaymentStatus.Pending);
    assert.equal(checkout.payment?.provider, SECONDARY_PROVIDER);
  });

  it('6. fails the payment when the create response is lost', async () => {
    const order = await createTestOrder();

    provider.createFailure = FakeCreateFailure.LostResponse;

    const response = await requestPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PRIMARY_PROVIDER);
    const failedPayment = await testApp.dataSource.getRepository(Payment).findOneByOrFail({ orderId: order.id });

    assert.equal(response.status, HttpStatus.SERVICE_UNAVAILABLE);
    assert.equal(failedPayment.status, PaymentStatus.Failed);
    assert.equal(failedPayment.failureReason, PROVIDER_UNAVAILABLE_FAILURE_REASON);
    assert.equal(provider.findPaymentsByReference(failedPayment.id).length, 1);
  });

  it('7. repeats the create call with the same key for a payment the API left unsent', async () => {
    const order = await createTestOrder();
    const paymentId = await insertUnsentPayment(order);
    const providerPayment = provider.addPayment(paymentId, {
      status: FakePaymentStatus.Pending,
      amountMinor: order.totals.totalMinor,
      currency: order.currency,
      merchantReference: paymentId,
      failureReason: null,
    });

    await testApp.paymentReconciliationJob.reconcileDuePayments();

    const payment = await findPayment(paymentId);

    assert.equal(payment.status, PaymentStatus.Pending);
    assert.equal(payment.providerPaymentId, providerPayment.id);
    assert.equal(provider.findPaymentsByReference(paymentId).length, 1);
  });

  it('8. fails an unsent payment when the provider is still unreachable', async () => {
    const paymentId = await insertUnsentPayment(await createTestOrder());

    provider.createFailure = FakeCreateFailure.Error;
    await testApp.paymentReconciliationJob.reconcileDuePayments();

    const payment = await findPayment(paymentId);

    assert.equal(payment.status, PaymentStatus.Failed);
    assert.equal(payment.failureReason, PROVIDER_UNAVAILABLE_FAILURE_REASON);
  });

  it('9. cancels at the provider the payment of a canceled or expired order', async () => {
    const canceled = await createPendingPayment();
    const expired = await createPendingPayment();

    await cancelOrder(testApp.baseUrl, CUSTOMER_EMAIL, canceled.orderId);
    await moveOrderPastPaymentWindow(testApp.dataSource, expired.orderId);
    assert.equal((await getOrder(testApp.baseUrl, CUSTOMER_EMAIL, expired.orderId)).status, OrderStatus.Expired);

    await testApp.paymentReconciliationJob.reconcileDuePayments();

    for (const { paymentId } of [canceled, expired]) {
      assert.equal((await findPayment(paymentId)).status, PaymentStatus.Canceled);
      assert.equal(provider.getPaymentByReference(paymentId).status, FakePaymentStatus.Canceled);
    }
  });

  it('10. keeps retrying the cancel while the provider fails it', async () => {
    const { orderId, paymentId } = await createPendingPayment();

    provider.cancelFails = true;
    await cancelOrder(testApp.baseUrl, CUSTOMER_EMAIL, orderId);
    await testApp.paymentReconciliationJob.reconcileDuePayments();

    const pendingPayment = await findPayment(paymentId);

    assert.equal(pendingPayment.status, PaymentStatus.Pending);
    assert.equal(pendingPayment.providerPaymentId, provider.getPaymentByReference(paymentId).id);

    provider.cancelFails = false;
    await runDuePaymentCheck(paymentId);

    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Canceled);
  });

  it('11. refunds a payment that succeeded at the provider after the order was canceled', async () => {
    const { orderId, paymentId } = await createPendingPayment();

    await cancelOrder(testApp.baseUrl, CUSTOMER_EMAIL, orderId);
    provider.completePayment(paymentId, FakePaymentStatus.Succeeded);
    await testApp.paymentReconciliationJob.reconcileDuePayments();

    const refunds = await testApp.dataSource.getRepository(Refund).findBy({ paymentId });

    assert.equal((await findPayment(paymentId)).status, PaymentStatus.Succeeded);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Canceled);
    assert.deepEqual(
      refunds.map((refund) => refund.reason),
      [REFUND_REASON_BY_ORDER_STATUS[OrderStatus.Canceled]],
    );
  });
});
