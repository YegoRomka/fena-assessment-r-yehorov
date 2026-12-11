import 'reflect-metadata';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { ErrorCode, OrderStatus, PaymentStatus, type ErrorResponse } from '@orders/shared';
import { In } from 'typeorm';

import { ERROR_DETAIL_REASON } from '#common/constants/error-detail-reasons.js';
import { REFUND_REASON } from '#common/constants/refund-reasons.js';
import { Coupon } from '#common/entities/coupon.entity.js';
import { Message } from '#common/entities/message.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { PaymentProviderEvent } from '#common/entities/payment-provider-event.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { Product } from '#common/entities/product.entity.js';
import { Refund } from '#common/entities/refund.entity.js';
import { MessageStatus } from '#common/enums/message-status.js';
import { MessagesService } from '#modules/messages/messages.service.js';
import {
  getOrderCanceledMessageKey,
  getOrderExpiredMessageKey,
  getOrderPaidMessageKey,
} from '#modules/orders/messages/helpers/order-message-keys.js';
import { insertPendingRefund } from '#modules/payments/refunds/helpers/refund-requests.js';

import {
  createOrder,
  requestCouponChange,
  requestOrderCancel,
  requestOrderCreate,
  requestPayment,
  requestRefund,
  startPayment,
} from '../support/api/orders-api.js';
import { PaymentEventType } from '../support/api/payment-webhooks.constants.js';
import { sendSignedPaymentEvent } from '../support/api/payment-webhooks.js';
import { startTestApp } from '../support/app/test-app.js';
import type { TestApp } from '../support/app/test-app.types.js';
import { makePaymentDue, moveOrderPastPaymentWindow, postponeDueRows } from '../support/database/database-time.js';
import { FakePaymentStatus } from '../support/fakes/fake-payment-provider.constants.js';
import type { FakePaymentProvider } from '../support/fakes/fake-payment-provider.js';
import {
  ALICE_EMAIL,
  ALICE_ID,
  BOB_EMAIL,
  CANCELED_REFUND_REASON,
  EXPIRED_REFUND_REASON,
  FURNITURE_COUPON_CODE,
  FURNITURE_ITEMS,
  LAST_UNIT_ITEMS,
  LAST_UNIT_PRODUCT_ID,
  LAST_UNIT_STOCK,
  ORDER_COUPON_CODE,
  ORDER_ITEMS,
  PLENTIFUL_PRODUCT_ID,
  POSTPONE_SECONDS,
  PRIMARY_PROVIDER,
  RACE_REPEATS,
  REPLICA_MESSAGE_BODY,
  REPLICA_MESSAGE_KEY_PREFIX,
  REPLICA_MESSAGE_SUBJECT,
  REPLICA_ROW_COUNT,
  SECONDARY_PROVIDER,
  SOLD_OUT_STOCK,
} from './06-concurrency.constants.js';

describe('06 concurrency', () => {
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

    testApp.mailProvider.reset();
  });

  async function readErrorCode(response: Response): Promise<ErrorCode> {
    return ((await response.json()) as ErrorResponse).code;
  }

  async function findOrderStatus(orderId: string): Promise<OrderStatus> {
    return (await testApp.dataSource.getRepository(Order).findOneByOrFail({ id: orderId })).status;
  }

  async function findStock(productId: string): Promise<number> {
    return (await testApp.dataSource.getRepository(Product).findOneByOrFail({ id: productId })).inStock;
  }

  async function isCouponUsed(code: string): Promise<boolean> {
    return (await testApp.dataSource.getRepository(Coupon).findOneByOrFail({ customerId: ALICE_ID, code })).expired;
  }

  async function releaseAliceCoupons(): Promise<void> {
    await testApp.dataSource
      .getRepository(Coupon)
      .update({ customerId: ALICE_ID, code: In([ORDER_COUPON_CODE, FURNITURE_COUPON_CODE]) }, { expired: false });
  }

  function countMessages(idempotencyKey: string): Promise<number> {
    return testApp.dataSource.getRepository(Message).countBy({ idempotencyKey });
  }

  async function findRefundReasons(paymentId: string): Promise<string[]> {
    const refunds = await testApp.dataSource.getRepository(Refund).findBy({ paymentId });

    return refunds.map((refund) => refund.reason);
  }

  async function startOrderPayment(): Promise<{ orderId: string; paymentId: string }> {
    const order = await createOrder(testApp.baseUrl, ALICE_EMAIL, ORDER_ITEMS);
    const checkout = await startPayment(testApp.baseUrl, ALICE_EMAIL, order.id, PRIMARY_PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);

    return { orderId: order.id, paymentId };
  }

  function sendPaymentSuccess(paymentId: string): Promise<Response> {
    provider.completePayment(paymentId, FakePaymentStatus.Succeeded);

    return sendSignedPaymentEvent(
      testApp.baseUrl,
      PRIMARY_PROVIDER,
      PaymentEventType.Succeeded,
      provider.getPaymentByReference(paymentId),
    );
  }

  async function insertPendingPayment(payment: Pick<Payment, 'orderId' | 'amountMinor' | 'currency'>): Promise<string> {
    const insertResult = await testApp.dataSource
      .createQueryBuilder()
      .insert()
      .into(Payment)
      .values({
        ...payment,
        provider: PRIMARY_PROVIDER,
        providerPaymentId: null,
        status: PaymentStatus.Pending,
        failureReason: null,
      })
      .returning(['id'])
      .updateEntity(false)
      .execute();
    const [{ id: paymentId }] = insertResult.raw as { id: string }[];

    return paymentId;
  }

  function assertDisjointLeases(leases: [string[], string[]], expectedIds: string[]): void {
    const [firstLease, secondLease] = leases;
    const leasedIds = [...firstLease, ...secondLease];

    assert.equal(new Set(leasedIds).size, leasedIds.length);

    for (const id of expectedIds) {
      assert.ok(leasedIds.includes(id));
    }
  }

  it('1. two orders take the last unit: one is created, stock never goes below zero', async () => {
    for (let round = 1; round <= RACE_REPEATS; round += 1) {
      await testApp.dataSource
        .getRepository(Product)
        .update({ id: LAST_UNIT_PRODUCT_ID }, { inStock: LAST_UNIT_STOCK });

      const responses = await Promise.all(
        [ALICE_EMAIL, BOB_EMAIL].map((email) => requestOrderCreate(testApp.baseUrl, email, LAST_UNIT_ITEMS)),
      );
      const rejected = responses.filter((response) => !response.ok);

      assert.equal(responses.filter((response) => response.ok).length, 1);
      assert.equal(rejected.length, 1);
      assert.equal(await readErrorCode(rejected[0]), ErrorCode.InsufficientStock);
      assert.equal(await findStock(LAST_UNIT_PRODUCT_ID), SOLD_OUT_STOCK);
    }
  });

  it('2. two orders use the same coupon: one is created', async () => {
    for (let round = 1; round <= RACE_REPEATS; round += 1) {
      await releaseAliceCoupons();

      const responses = await Promise.all(
        [ORDER_COUPON_CODE, ORDER_COUPON_CODE].map((couponCode) =>
          requestOrderCreate(testApp.baseUrl, ALICE_EMAIL, ORDER_ITEMS, couponCode),
        ),
      );
      const rejected = responses.filter((response) => !response.ok);

      assert.equal(rejected.length, 1);
      assert.equal(await readErrorCode(rejected[0]), ErrorCode.CouponAlreadyUsed);
    }
  });

  it('3. two clicks on Pay create one payment at our side and at the provider', async () => {
    for (let round = 1; round <= RACE_REPEATS; round += 1) {
      const order = await createOrder(testApp.baseUrl, ALICE_EMAIL, ORDER_ITEMS);
      const checkouts = await Promise.all([
        startPayment(testApp.baseUrl, ALICE_EMAIL, order.id, PRIMARY_PROVIDER),
        startPayment(testApp.baseUrl, ALICE_EMAIL, order.id, PRIMARY_PROVIDER),
      ]);
      const [firstPaymentId, secondPaymentId] = checkouts.map((checkout) => checkout.payment?.id);

      assert.ok(firstPaymentId);
      assert.equal(secondPaymentId, firstPaymentId);
      assert.equal(await testApp.dataSource.getRepository(Payment).countBy({ orderId: order.id }), 1);
      assert.equal(provider.findPaymentsByReference(firstPaymentId).length, 1);
    }
  });

  it('4. Pay with another provider while a payment is in progress is rejected', async () => {
    const { orderId } = await startOrderPayment();
    const response = await requestPayment(testApp.baseUrl, ALICE_EMAIL, orderId, SECONDARY_PROVIDER);
    const body = (await response.json()) as ErrorResponse & { details: { reason: string } };

    assert.equal(body.code, ErrorCode.OrderNotPayable);
    assert.equal(body.details.reason, ERROR_DETAIL_REASON.PaymentInProgress);
    assert.equal(await testApp.dataSource.getRepository(Payment).countBy({ orderId }), 1);
  });

  it('5. a success and the expiry job at the end of the window: expired and refunded', async () => {
    for (let round = 1; round <= RACE_REPEATS; round += 1) {
      const { orderId, paymentId } = await startOrderPayment();

      await moveOrderPastPaymentWindow(testApp.dataSource, orderId);

      const [webhookResponse] = await Promise.all([
        sendPaymentSuccess(paymentId),
        testApp.orderExpiryJob.expireDueOrders(),
      ]);
      const payment = await testApp.dataSource.getRepository(Payment).findOneByOrFail({ id: paymentId });

      assert.ok(webhookResponse.ok);
      assert.equal(payment.status, PaymentStatus.Succeeded);
      assert.equal(await findOrderStatus(orderId), OrderStatus.Expired);
      assert.deepEqual(await findRefundReasons(paymentId), [EXPIRED_REFUND_REASON]);
      assert.equal(await countMessages(getOrderExpiredMessageKey(orderId)), 1);
      assert.equal(await countMessages(getOrderPaidMessageKey(orderId)), 0);
    }
  });

  it('6. a success and a customer cancel: paid or canceled with a refund, never both', async () => {
    for (let round = 1; round <= RACE_REPEATS; round += 1) {
      const { orderId, paymentId } = await startOrderPayment();
      const [webhookResponse, cancelResponse] = await Promise.all([
        sendPaymentSuccess(paymentId),
        requestOrderCancel(testApp.baseUrl, ALICE_EMAIL, orderId),
      ]);
      const orderStatus = await findOrderStatus(orderId);
      const refundReasons = await findRefundReasons(paymentId);

      assert.ok(webhookResponse.ok);

      if (orderStatus === OrderStatus.Paid) {
        assert.equal(await readErrorCode(cancelResponse), ErrorCode.InvalidStatusTransition);
        assert.deepEqual(refundReasons, []);
      } else {
        assert.equal(orderStatus, OrderStatus.Canceled);
        assert.ok(cancelResponse.ok);
        assert.deepEqual(refundReasons, [CANCELED_REFUND_REASON]);
      }
    }
  });

  it('7. a cancel and the expiry job on an overdue order: expired once, coupon kept used', async () => {
    for (let round = 1; round <= RACE_REPEATS; round += 1) {
      await releaseAliceCoupons();

      const stockBefore = await findStock(PLENTIFUL_PRODUCT_ID);
      const order = await createOrder(testApp.baseUrl, ALICE_EMAIL, ORDER_ITEMS, ORDER_COUPON_CODE);

      await moveOrderPastPaymentWindow(testApp.dataSource, order.id);

      const [cancelResponse] = await Promise.all([
        requestOrderCancel(testApp.baseUrl, ALICE_EMAIL, order.id),
        testApp.orderExpiryJob.expireDueOrders(),
      ]);

      assert.equal(await readErrorCode(cancelResponse), ErrorCode.InvalidStatusTransition);
      assert.equal(await findOrderStatus(order.id), OrderStatus.Expired);
      assert.equal(await isCouponUsed(ORDER_COUPON_CODE), true);
      assert.equal(await findStock(PLENTIFUL_PRODUCT_ID), stockBefore);
      assert.equal(await countMessages(getOrderExpiredMessageKey(order.id)), 1);
      assert.equal(await countMessages(getOrderCanceledMessageKey(order.id)), 0);
    }
  });

  it('8. a coupon change and a cancel: canceled with both coupons unused', async () => {
    for (let round = 1; round <= RACE_REPEATS; round += 1) {
      await releaseAliceCoupons();

      const order = await createOrder(testApp.baseUrl, ALICE_EMAIL, FURNITURE_ITEMS, FURNITURE_COUPON_CODE);
      const [, cancelResponse] = await Promise.all([
        requestCouponChange(testApp.baseUrl, ALICE_EMAIL, order.id, ORDER_COUPON_CODE),
        requestOrderCancel(testApp.baseUrl, ALICE_EMAIL, order.id),
      ]);

      assert.ok(cancelResponse.ok);
      assert.equal(await findOrderStatus(order.id), OrderStatus.Canceled);
      assert.equal(await isCouponUsed(FURNITURE_COUPON_CODE), false);
      assert.equal(await isCouponUsed(ORDER_COUPON_CODE), false);
    }
  });

  it('9. a second succeeded payment of a paid order is refunded as a duplicate', async () => {
    const { orderId, paymentId } = await startOrderPayment();

    assert.ok((await sendPaymentSuccess(paymentId)).ok);

    const firstPayment = await testApp.dataSource.getRepository(Payment).findOneByOrFail({ id: paymentId });
    const duplicatePaymentId = await insertPendingPayment({
      orderId,
      amountMinor: firstPayment.amountMinor,
      currency: firstPayment.currency,
    });
    const providerPayment = provider.addPayment(duplicatePaymentId, {
      status: FakePaymentStatus.Succeeded,
      amountMinor: firstPayment.amountMinor,
      currency: firstPayment.currency,
      merchantReference: duplicatePaymentId,
      failureReason: null,
    });

    await sendSignedPaymentEvent(testApp.baseUrl, PRIMARY_PROVIDER, PaymentEventType.Succeeded, providerPayment);

    assert.equal(await findOrderStatus(orderId), OrderStatus.Paid);
    assert.equal(await countMessages(getOrderPaidMessageKey(orderId)), 1);
    assert.deepEqual(await findRefundReasons(paymentId), []);
    assert.deepEqual(await findRefundReasons(duplicatePaymentId), [REFUND_REASON.DuplicatePayment]);
  });

  it('10. a webhook and the payment check for one payment apply it once', async () => {
    for (let round = 1; round <= RACE_REPEATS; round += 1) {
      const { orderId, paymentId } = await startOrderPayment();

      provider.completePayment(paymentId, FakePaymentStatus.Succeeded);
      await makePaymentDue(testApp.dataSource, paymentId);

      const [webhookResponse] = await Promise.all([
        sendPaymentSuccess(paymentId),
        testApp.paymentReconciliationJob.reconcileDuePayments(),
      ]);

      assert.ok(webhookResponse.ok);
      assert.equal(await findOrderStatus(orderId), OrderStatus.Paid);
      assert.equal(await countMessages(getOrderPaidMessageKey(orderId)), 1);
      assert.equal(await testApp.dataSource.getRepository(PaymentProviderEvent).countBy({ paymentId }), 1);
      assert.deepEqual(await findRefundReasons(paymentId), []);
    }
  });

  it('11. a refund requested twice creates one refund', async () => {
    for (let round = 1; round <= RACE_REPEATS; round += 1) {
      const { orderId, paymentId } = await startOrderPayment();

      assert.ok((await sendPaymentSuccess(paymentId)).ok);

      const responses = await Promise.all([
        requestRefund(testApp.baseUrl, ALICE_EMAIL, orderId),
        requestRefund(testApp.baseUrl, ALICE_EMAIL, orderId),
      ]);
      const rejected = responses.filter((response) => !response.ok);

      assert.equal(rejected.length, 1);
      assert.equal(await readErrorCode(rejected[0]), ErrorCode.RefundInProgress);
      assert.equal(await testApp.dataSource.getRepository(Refund).countBy({ paymentId }), 1);
    }
  });

  it('12. two expiry job replicas expire every order once', async () => {
    const stockBefore = await findStock(PLENTIFUL_PRODUCT_ID);
    const orderIds: string[] = [];

    for (let index = 0; index < REPLICA_ROW_COUNT; index += 1) {
      const order = await createOrder(testApp.baseUrl, ALICE_EMAIL, ORDER_ITEMS);

      await moveOrderPastPaymentWindow(testApp.dataSource, order.id);
      orderIds.push(order.id);
    }

    await Promise.all([testApp.orderExpiryJob.expireDueOrders(), testApp.orderExpiryJob.expireDueOrders()]);

    for (const orderId of orderIds) {
      assert.equal(await findOrderStatus(orderId), OrderStatus.Expired);
      assert.equal(await countMessages(getOrderExpiredMessageKey(orderId)), 1);
    }

    assert.equal(await findStock(PLENTIFUL_PRODUCT_ID), stockBefore);
  });

  it('13. two check replicas lease every due payment and refund once', async () => {
    const paymentIds: string[] = [];

    await postponeDueRows(testApp.dataSource, Payment, POSTPONE_SECONDS);
    await postponeDueRows(testApp.dataSource, Refund, POSTPONE_SECONDS);

    for (let index = 0; index < REPLICA_ROW_COUNT; index += 1) {
      const order = await createOrder(testApp.baseUrl, ALICE_EMAIL, ORDER_ITEMS);
      const paymentId = await insertPendingPayment({
        orderId: order.id,
        amountMinor: order.totals.totalMinor,
        currency: order.currency,
      });

      await makePaymentDue(testApp.dataSource, paymentId);
      paymentIds.push(paymentId);
    }

    const refundIds = await testApp.dataSource.transaction(async (manager) => {
      const insertedRefundIds: string[] = [];

      for (const paymentId of paymentIds) {
        insertedRefundIds.push(await insertPendingRefund(manager, paymentId, REFUND_REASON.DuplicatePayment));
      }

      return insertedRefundIds;
    });
    const paymentLeases = await Promise.all([
      testApp.paymentReconciliationJob.leaseDuePayments(),
      testApp.paymentReconciliationJob.leaseDuePayments(),
    ]);
    const refundLeases = await Promise.all([
      testApp.refundReconciliationJob.leaseDueRefunds(),
      testApp.refundReconciliationJob.leaseDueRefunds(),
    ]);

    assertDisjointLeases(paymentLeases, paymentIds);
    assertDisjointLeases(refundLeases, refundIds);
  });

  it('14. two message job replicas send every message once', async () => {
    await postponeDueRows(testApp.dataSource, Message, POSTPONE_SECONDS);

    const idempotencyKeys = Array.from(
      { length: REPLICA_ROW_COUNT },
      (_, index) => `${REPLICA_MESSAGE_KEY_PREFIX}${index}`,
    );

    for (const idempotencyKey of idempotencyKeys) {
      await MessagesService.requestMessage(testApp.dataSource.manager, {
        idempotencyKey,
        recipient: ALICE_EMAIL,
        subject: REPLICA_MESSAGE_SUBJECT,
        body: REPLICA_MESSAGE_BODY,
      });
    }

    await Promise.all([
      testApp.messageSendingJob.dispatchPendingMessages(),
      testApp.messageSendingJob.dispatchPendingMessages(),
    ]);

    const messages = await testApp.dataSource.getRepository(Message).findBy({ idempotencyKey: In(idempotencyKeys) });

    for (const message of messages) {
      assert.equal(message.status, MessageStatus.Sent);
      assert.equal(message.attempts, 1);
      assert.equal(testApp.mailProvider.findMailsByKey(message.id).length, 1);
    }

    assert.equal(messages.length, REPLICA_ROW_COUNT);
  });
});
