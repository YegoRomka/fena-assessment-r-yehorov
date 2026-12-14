import 'reflect-metadata';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { OrderStatus, PaymentStatus, RefundStatus } from '@orders/shared';
import { In } from 'typeorm';

import { Message } from '#common/entities/message.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { Product } from '#common/entities/product.entity.js';
import { Refund } from '#common/entities/refund.entity.js';
import { MessageStatus } from '#common/enums/message-status.js';
import { MESSAGES_LEASE_SECONDS } from '#modules/messages/jobs/message-sending.constants.js';
import { MessageSendingJob } from '#modules/messages/jobs/message-sending.job.js';
import { MessagesService } from '#modules/messages/messages.service.js';
import { MockMailProvider } from '#modules/messages/providers/mock-mail.provider.js';
import { OrderExpiryService } from '#modules/orders/expiry/order-expiry.service.js';
import {
  getOrderExpiredMessageKey,
  getOrderPaidMessageKey,
  getOrderRefundedMessageKey,
} from '#modules/orders/messages/helpers/order-message-keys.js';
import { PAYMENT_RECONCILIATION_LEASE_SECONDS } from '#modules/payments/jobs/payment-reconciliation.constants.js';
import { REFUND_RECONCILIATION_LEASE_SECONDS } from '#modules/payments/refunds/jobs/refund-reconciliation.constants.js';

import { createOrder, createRefund, startPayment } from '../support/api/orders-api.js';
import { PaymentEventType } from '../support/api/payment-webhooks.constants.js';
import { sendSignedPaymentEvent } from '../support/api/payment-webhooks.js';
import { startTestApp } from '../support/app/test-app.js';
import type { TestApp } from '../support/app/test-app.types.js';
import {
  findSecondsUntilMessageAttempt,
  findSecondsUntilNextAttempt,
  findSecondsUntilRefundAttempt,
  makeMessageDue,
  makePaymentDue,
  makeRefundDue,
  moveOrderPastPaymentWindow,
  postponeDueRows,
} from '../support/database/database-time.js';
import { CrashingMailProvider } from '../support/fakes/crashing-mail-provider.js';
import { FakePaymentStatus, FakeRefundStatus } from '../support/fakes/fake-payment-provider.constants.js';
import type { FakePaymentProvider } from '../support/fakes/fake-payment-provider.js';
import {
  BATCH_MESSAGE_BODY,
  BATCH_MESSAGE_KEY_PREFIX,
  BATCH_MESSAGE_SUBJECT,
  BATCH_ROW_COUNT,
  CUSTOMER_EMAIL,
  EXPIRY_CRASH_ERROR,
  LEASE_TOLERANCE_SECONDS,
  ORDER_ITEMS,
  POSTPONE_SECONDS,
  PRODUCT_ID,
  PROVIDER,
  STORED_RESULTS_BEFORE_CRASH,
} from './07-worker-crash-recovery.constants.js';

describe('07 worker crash recovery', () => {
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

    testApp.mailProvider.reset();
  });

  async function findOrderStatus(orderId: string): Promise<OrderStatus> {
    return (await testApp.dataSource.getRepository(Order).findOneByOrFail({ id: orderId })).status;
  }

  async function findStock(): Promise<number> {
    return (await testApp.dataSource.getRepository(Product).findOneByOrFail({ id: PRODUCT_ID })).inStock;
  }

  function countMessages(idempotencyKey: string): Promise<number> {
    return testApp.dataSource.getRepository(Message).countBy({ idempotencyKey });
  }

  function assertLeasedFor(secondsUntilNextAttempt: number, leaseSeconds: number): void {
    assert.ok(secondsUntilNextAttempt > leaseSeconds - LEASE_TOLERANCE_SECONDS);
    assert.ok(secondsUntilNextAttempt <= leaseSeconds);
  }

  async function startOrderPayment(): Promise<{ orderId: string; paymentId: string }> {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);
    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);

    return { orderId: order.id, paymentId };
  }

  it('1–2. a leased payment the worker did not process is taken again after the lease', async () => {
    const { orderId, paymentId } = await startOrderPayment();

    provider.completePayment(paymentId, FakePaymentStatus.Succeeded);
    await makePaymentDue(testApp.dataSource, paymentId);

    assert.ok((await testApp.paymentReconciliationJob.leaseDuePayments()).includes(paymentId));
    assertLeasedFor(
      await findSecondsUntilNextAttempt(testApp.dataSource, paymentId),
      PAYMENT_RECONCILIATION_LEASE_SECONDS,
    );
    assert.ok(!(await testApp.paymentReconciliationJob.leaseDuePayments()).includes(paymentId));
    assert.equal(
      (await testApp.dataSource.getRepository(Payment).findOneByOrFail({ id: paymentId })).status,
      PaymentStatus.Pending,
    );

    await makePaymentDue(testApp.dataSource, paymentId);
    await testApp.paymentReconciliationJob.reconcileDuePayments();
    await makePaymentDue(testApp.dataSource, paymentId);
    await testApp.paymentReconciliationJob.reconcileDuePayments();

    assert.equal(
      (await testApp.dataSource.getRepository(Payment).findOneByOrFail({ id: paymentId })).status,
      PaymentStatus.Succeeded,
    );
    assert.equal(await findOrderStatus(orderId), OrderStatus.Paid);
    assert.equal(await countMessages(getOrderPaidMessageKey(orderId)), 1);
  });

  it('3. a leased refund the worker did not process is taken again after the lease', async () => {
    const { orderId, paymentId } = await startOrderPayment();

    provider.completePayment(paymentId, FakePaymentStatus.Succeeded);
    assert.ok(
      (
        await sendSignedPaymentEvent(
          testApp.baseUrl,
          PROVIDER,
          PaymentEventType.Succeeded,
          provider.getPaymentByReference(paymentId),
        )
      ).ok,
    );

    const { refund } = await createRefund(testApp.baseUrl, CUSTOMER_EMAIL, orderId);

    assert.ok(refund);
    provider.completeRefund(refund.id, FakeRefundStatus.Succeeded);
    await makeRefundDue(testApp.dataSource, refund.id);

    assert.ok((await testApp.refundReconciliationJob.leaseDueRefunds()).includes(refund.id));
    assertLeasedFor(
      await findSecondsUntilRefundAttempt(testApp.dataSource, refund.id),
      REFUND_RECONCILIATION_LEASE_SECONDS,
    );
    assert.ok(!(await testApp.refundReconciliationJob.leaseDueRefunds()).includes(refund.id));
    assert.equal(
      (await testApp.dataSource.getRepository(Refund).findOneByOrFail({ id: refund.id })).status,
      RefundStatus.Pending,
    );

    await makeRefundDue(testApp.dataSource, refund.id);
    await testApp.refundReconciliationJob.reconcileDueRefunds();

    assert.equal(
      (await testApp.dataSource.getRepository(Refund).findOneByOrFail({ id: refund.id })).status,
      RefundStatus.Succeeded,
    );
    assert.equal(await findOrderStatus(orderId), OrderStatus.Refunded);
    assert.equal(await countMessages(getOrderRefundedMessageKey(orderId)), 1);
  });

  it('4. a message whose result was not stored is sent again after the lease, once at the provider', async () => {
    await postponeDueRows(testApp.dataSource, Message, POSTPONE_SECONDS);

    const idempotencyKeys = Array.from(
      { length: BATCH_ROW_COUNT },
      (_, index) => `${BATCH_MESSAGE_KEY_PREFIX}${index}`,
    );

    for (const idempotencyKey of idempotencyKeys) {
      await MessagesService.requestMessage(testApp.dataSource.manager, {
        idempotencyKey,
        recipient: CUSTOMER_EMAIL,
        subject: BATCH_MESSAGE_SUBJECT,
        body: BATCH_MESSAGE_BODY,
      });
    }

    const crashingJob = new MessageSendingJob(
      testApp.dataSource,
      new CrashingMailProvider(new MockMailProvider(), STORED_RESULTS_BEFORE_CRASH),
    );

    await crashingJob.dispatchPendingMessages();

    const findBatch = (): Promise<Message[]> =>
      testApp.dataSource.getRepository(Message).findBy({ idempotencyKey: In(idempotencyKeys) });
    const unstoredMessages = (await findBatch()).filter((message) => message.status === MessageStatus.Pending);

    assert.equal(unstoredMessages.length, BATCH_ROW_COUNT - STORED_RESULTS_BEFORE_CRASH);

    for (const message of unstoredMessages) {
      assert.equal(message.attempts, 1);
      assertLeasedFor(await findSecondsUntilMessageAttempt(testApp.dataSource, message.id), MESSAGES_LEASE_SECONDS);
    }

    assert.equal(testApp.mailProvider.mails.length, BATCH_ROW_COUNT);

    await testApp.messageSendingJob.dispatchPendingMessages();

    for (const message of unstoredMessages) {
      assert.equal(
        (await testApp.dataSource.getRepository(Message).findOneByOrFail({ id: message.id })).status,
        MessageStatus.Pending,
      );
      await makeMessageDue(testApp.dataSource, message.id);
    }

    await testApp.messageSendingJob.dispatchPendingMessages();

    for (const message of await findBatch()) {
      assert.equal(message.status, MessageStatus.Sent);
      assert.equal(testApp.mailProvider.findMailsByKey(message.id).length, 1);
    }

    for (const message of unstoredMessages) {
      assert.equal((await testApp.dataSource.getRepository(Message).findOneByOrFail({ id: message.id })).attempts, 2);
    }

    assert.equal(testApp.mailProvider.mails.length, BATCH_ROW_COUNT);
  });

  it('5. an expiry batch that fails before commit is rolled back and expired once later', async () => {
    const stockBefore = await findStock();
    const orderIds: string[] = [];

    for (let index = 0; index < BATCH_ROW_COUNT; index += 1) {
      const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);

      await moveOrderPastPaymentWindow(testApp.dataSource, order.id);
      orderIds.push(order.id);
    }

    await assert.rejects(
      testApp.dataSource.transaction(async (manager) => {
        await OrderExpiryService.expireDueOrders(manager);
        throw new Error(EXPIRY_CRASH_ERROR);
      }),
    );

    for (const orderId of orderIds) {
      assert.equal(await findOrderStatus(orderId), OrderStatus.New);
      assert.equal(await countMessages(getOrderExpiredMessageKey(orderId)), 0);
    }

    assert.equal(await findStock(), stockBefore - BATCH_ROW_COUNT);

    await testApp.orderExpiryJob.expireDueOrders();
    await testApp.orderExpiryJob.expireDueOrders();

    for (const orderId of orderIds) {
      assert.equal(await findOrderStatus(orderId), OrderStatus.Expired);
      assert.equal(await countMessages(getOrderExpiredMessageKey(orderId)), 1);
    }

    assert.equal(await findStock(), stockBefore);
  });
});
