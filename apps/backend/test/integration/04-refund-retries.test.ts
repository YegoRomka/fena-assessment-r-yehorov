import 'reflect-metadata';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { OrderStatus, RefundStatus } from '@orders/shared';

import { Message } from '#common/entities/message.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Product } from '#common/entities/product.entity.js';
import { Refund } from '#common/entities/refund.entity.js';
import {
  getOrderRefundedMessageKey,
  getPaymentRefundedMessageKey,
} from '#modules/orders/messages/helpers/order-message-keys.js';
import type { RefundView } from '#modules/orders/orders.dto.js';
import {
  AUTOMATIC_REFUND_MAX_ATTEMPTS,
  AUTOMATIC_REFUND_RETRY_DELAY_SECONDS,
} from '#modules/payments/refunds/refunds.constants.js';

import { findSecondsUntilRefundAttempt, makeRefundDue } from '../support/database-time.js';
import {
  FakeCreateFailure,
  FakePaymentStatus,
  FakeProviderErrorCode,
  FakeRefundStatus,
} from '../support/fake-payment-provider.constants.js';
import type { FakePaymentProvider } from '../support/fake-payment-provider.js';
import { cancelOrder, createOrder, createRefund, startPayment } from '../support/orders-api.js';
import { PaymentEventType, RefundEventType } from '../support/payment-webhooks.constants.js';
import { buildRefundEventBody, postSignedWebhook, sendSignedPaymentEvent } from '../support/payment-webhooks.js';
import { startTestApp } from '../support/test-app.js';
import type { TestApp } from '../support/test-app.types.js';
import {
  AUTOMATIC_REFUND_REASON,
  CUSTOMER_EMAIL,
  CUSTOMER_REQUEST_REASON,
  ORDER_ITEMS,
  PRODUCT_ID,
  PROVIDER,
  REFUND_DECLINED_FAILURE_REASON,
  RETRY_DELAY_TOLERANCE_SECONDS,
  UNREACHABLE_REFUND_CASES,
} from './04-refund-retries.constants.js';

describe('04 refund retries', () => {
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
    for (const fakeProvider of Object.values(testApp.paymentProviders)) {
      fakeProvider.reset();
    }
  });

  async function findOrderStatus(orderId: string): Promise<OrderStatus> {
    const order = await testApp.dataSource.getRepository(Order).findOneByOrFail({ id: orderId });

    return order.status;
  }

  async function findStock(): Promise<number> {
    const product = await testApp.dataSource.getRepository(Product).findOneByOrFail({ id: PRODUCT_ID });

    return product.inStock;
  }

  function findRefunds(paymentId: string): Promise<Refund[]> {
    return testApp.dataSource.getRepository(Refund).find({ where: { paymentId }, order: { createdAt: 'ASC' } });
  }

  function findRefund(refundId: string): Promise<Refund> {
    return testApp.dataSource.getRepository(Refund).findOneByOrFail({ id: refundId });
  }

  function findPendingRefund(paymentId: string): Promise<Refund> {
    return testApp.dataSource.getRepository(Refund).findOneByOrFail({ paymentId, status: RefundStatus.Pending });
  }

  function countMessages(idempotencyKey: string): Promise<number> {
    return testApp.dataSource.getRepository(Message).countBy({ idempotencyKey });
  }

  async function sendPaymentSuccess(paymentId: string): Promise<void> {
    provider.completePayment(paymentId, FakePaymentStatus.Succeeded);

    const response = await sendSignedPaymentEvent(
      testApp.baseUrl,
      PROVIDER,
      PaymentEventType.Succeeded,
      provider.getPaymentByReference(paymentId),
    );

    assert.ok(response.ok);
  }

  async function startOrderPayment(): Promise<{ orderId: string; paymentId: string }> {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);
    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);

    return { orderId: order.id, paymentId };
  }

  async function createPaidOrder(): Promise<{ orderId: string; paymentId: string }> {
    const paidOrder = await startOrderPayment();

    await sendPaymentSuccess(paidOrder.paymentId);
    assert.equal(await findOrderStatus(paidOrder.orderId), OrderStatus.Paid);

    return paidOrder;
  }

  async function createCanceledOrderPaidLate(): Promise<{ orderId: string; paymentId: string }> {
    const canceledOrder = await startOrderPayment();

    await cancelOrder(testApp.baseUrl, CUSTOMER_EMAIL, canceledOrder.orderId);
    await sendPaymentSuccess(canceledOrder.paymentId);

    return canceledOrder;
  }

  async function requestCustomerRefund(orderId: string): Promise<RefundView> {
    const { refund } = await createRefund(testApp.baseUrl, CUSTOMER_EMAIL, orderId);

    assert.ok(refund);

    return refund;
  }

  async function sendRefundEvent(type: string, refundId: string): Promise<void> {
    const body = buildRefundEventBody(type, provider.getRefundByReference(refundId));
    const response = await postSignedWebhook(testApp.baseUrl, PROVIDER, body);

    assert.ok(response.ok);
  }

  async function succeedRefundByWebhook(refundId: string): Promise<void> {
    provider.completeRefund(refundId, FakeRefundStatus.Succeeded);
    await sendRefundEvent(RefundEventType.Succeeded, refundId);
  }

  async function failRefundByWebhook(refundId: string): Promise<void> {
    provider.completeRefund(refundId, FakeRefundStatus.Failed, REFUND_DECLINED_FAILURE_REASON);
    await sendRefundEvent(RefundEventType.Failed, refundId);
  }

  async function runDueRefundCheck(refundId: string): Promise<void> {
    await makeRefundDue(testApp.dataSource, refundId);
    await testApp.refundReconciliationJob.reconcileDueRefunds();
  }

  it('1. a customer refund the provider fails leaves the order paid', async () => {
    const { orderId } = await createPaidOrder();
    const refund = await requestCustomerRefund(orderId);

    assert.equal(refund.status, RefundStatus.Pending);
    assert.equal(refund.reason, CUSTOMER_REQUEST_REASON);

    await failRefundByWebhook(refund.id);

    const failedRefund = await findRefund(refund.id);

    assert.equal(failedRefund.status, RefundStatus.Failed);
    assert.equal(failedRefund.failureReason, REFUND_DECLINED_FAILURE_REASON);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Paid);
  });

  it('2. a new request after a failed refund refunds the order once', async () => {
    const { orderId, paymentId } = await createPaidOrder();
    const stockAfterPayment = await findStock();
    const failedRefund = await requestCustomerRefund(orderId);

    await failRefundByWebhook(failedRefund.id);

    const refund = await requestCustomerRefund(orderId);

    await succeedRefundByWebhook(refund.id);

    const refunds = await findRefunds(paymentId);

    assert.deepEqual(
      refunds.map(({ id, status }) => ({ id, status })),
      [
        { id: failedRefund.id, status: RefundStatus.Failed },
        { id: refund.id, status: RefundStatus.Succeeded },
      ],
    );
    assert.equal(await findOrderStatus(orderId), OrderStatus.Refunded);
    assert.equal(await countMessages(getOrderRefundedMessageKey(orderId)), 1);
    assert.equal(await findStock(), stockAfterPayment);
  });

  it('3. a repeated refund event changes nothing', async () => {
    const { orderId, paymentId } = await createPaidOrder();
    const refund = await requestCustomerRefund(orderId);

    provider.completeRefund(refund.id, FakeRefundStatus.Succeeded);

    const body = buildRefundEventBody(RefundEventType.Succeeded, provider.getRefundByReference(refund.id));

    assert.ok((await postSignedWebhook(testApp.baseUrl, PROVIDER, body)).ok);
    assert.ok((await postSignedWebhook(testApp.baseUrl, PROVIDER, body)).ok);
    await sendRefundEvent(RefundEventType.Succeeded, refund.id);

    const refunds = await findRefunds(paymentId);

    assert.deepEqual(
      refunds.map(({ status }) => status),
      [RefundStatus.Succeeded],
    );
    assert.equal(await findOrderStatus(orderId), OrderStatus.Refunded);
    assert.equal(await countMessages(getOrderRefundedMessageKey(orderId)), 1);
  });

  it('4. the refund check applies a success the webhook did not deliver, after the grace period', async () => {
    const { orderId } = await createPaidOrder();
    const refund = await requestCustomerRefund(orderId);

    provider.completeRefund(refund.id, FakeRefundStatus.Succeeded);
    await testApp.refundReconciliationJob.reconcileDueRefunds();

    assert.equal((await findRefund(refund.id)).status, RefundStatus.Pending);

    await runDueRefundCheck(refund.id);

    assert.equal((await findRefund(refund.id)).status, RefundStatus.Succeeded);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Refunded);
  });

  it('5. a refund the provider was unreachable for is created once by the check with the same key', async () => {
    for (const { createFailure, providerRefundsBeforeCheck } of UNREACHABLE_REFUND_CASES) {
      const { orderId } = await createPaidOrder();

      provider.refundCreateFailure = createFailure;

      const refund = await requestCustomerRefund(orderId);

      assert.equal(refund.status, RefundStatus.Pending, createFailure);
      assert.equal((await findRefund(refund.id)).providerRefundId, null, createFailure);
      assert.equal(provider.findRefundsByReference(refund.id).length, providerRefundsBeforeCheck, createFailure);

      provider.refundCreateFailure = FakeCreateFailure.None;
      await runDueRefundCheck(refund.id);

      const [providerRefund] = provider.findRefundsByReference(refund.id);

      assert.equal(provider.findRefundsByReference(refund.id).length, 1, createFailure);
      assert.equal((await findRefund(refund.id)).providerRefundId, providerRefund.id, createFailure);

      provider.completeRefund(refund.id, FakeRefundStatus.Succeeded);
      await runDueRefundCheck(refund.id);

      assert.equal((await findRefund(refund.id)).status, RefundStatus.Succeeded, createFailure);
      assert.equal(await findOrderStatus(orderId), OrderStatus.Refunded, createFailure);
    }
  });

  it('6. a customer refund the provider rejects fails at once and can be requested again', async () => {
    const { orderId } = await createPaidOrder();

    provider.refundCreateFailure = FakeCreateFailure.Rejected;

    const rejectedRefund = await requestCustomerRefund(orderId);

    assert.equal(rejectedRefund.status, RefundStatus.Failed);
    assert.equal(rejectedRefund.failureReason, FakeProviderErrorCode.PaymentNotRefundable);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Paid);

    provider.refundCreateFailure = FakeCreateFailure.None;

    const refund = await requestCustomerRefund(orderId);

    assert.notEqual(refund.id, rejectedRefund.id);
    assert.equal(refund.status, RefundStatus.Pending);
  });

  it('7. a failed automatic refund is retried after the retry delay', async () => {
    const { orderId, paymentId } = await createCanceledOrderPaidLate();

    provider.refundCreateFailure = FakeCreateFailure.Rejected;
    await testApp.refundReconciliationJob.reconcileDueRefunds();

    const refunds = await findRefunds(paymentId);

    assert.deepEqual(
      refunds.map(({ status, reason }) => ({ status, reason })),
      [
        { status: RefundStatus.Failed, reason: AUTOMATIC_REFUND_REASON },
        { status: RefundStatus.Pending, reason: AUTOMATIC_REFUND_REASON },
      ],
    );

    const secondsUntilRetry = await findSecondsUntilRefundAttempt(testApp.dataSource, refunds[1].id);

    assert.ok(secondsUntilRetry > AUTOMATIC_REFUND_RETRY_DELAY_SECONDS - RETRY_DELAY_TOLERANCE_SECONDS);
    assert.ok(secondsUntilRetry <= AUTOMATIC_REFUND_RETRY_DELAY_SECONDS);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Canceled);
  });

  it('8. an automatic refund stops after the maximum number of attempts', async () => {
    const { orderId, paymentId } = await createCanceledOrderPaidLate();

    provider.refundCreateFailure = FakeCreateFailure.Rejected;

    for (let attempt = 1; attempt <= AUTOMATIC_REFUND_MAX_ATTEMPTS; attempt += 1) {
      await runDueRefundCheck((await findPendingRefund(paymentId)).id);
    }

    for (const refund of await findRefunds(paymentId)) {
      await runDueRefundCheck(refund.id);
    }

    const refunds = await findRefunds(paymentId);

    assert.equal(refunds.length, AUTOMATIC_REFUND_MAX_ATTEMPTS);
    assert.ok(refunds.every((refund) => refund.status === RefundStatus.Failed));
    assert.equal(await findOrderStatus(orderId), OrderStatus.Canceled);
    assert.equal(await countMessages(getPaymentRefundedMessageKey(paymentId)), 0);
  });

  it('9. an automatic refund that succeeds on retry sends one message and keeps the order', async () => {
    const { orderId, paymentId } = await createCanceledOrderPaidLate();

    provider.refundCreateFailure = FakeCreateFailure.Rejected;
    await testApp.refundReconciliationJob.reconcileDueRefunds();
    provider.refundCreateFailure = FakeCreateFailure.None;

    const retryRefund = await findPendingRefund(paymentId);

    await runDueRefundCheck(retryRefund.id);
    await succeedRefundByWebhook(retryRefund.id);

    const refunds = await findRefunds(paymentId);

    assert.deepEqual(
      refunds.map(({ status }) => status),
      [RefundStatus.Failed, RefundStatus.Succeeded],
    );
    assert.equal(await countMessages(getPaymentRefundedMessageKey(paymentId)), 1);
    assert.equal(await findOrderStatus(orderId), OrderStatus.Canceled);
  });
});
