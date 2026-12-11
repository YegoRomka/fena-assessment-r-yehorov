import 'reflect-metadata';

import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { HttpStatus } from '@nestjs/common';
import { ErrorCode, OrderStatus, PaymentStatus, type ErrorResponse } from '@orders/shared';

import { ERROR_DETAIL_REASON } from '#common/constants/error-detail-reasons.js';
import { Coupon } from '#common/entities/coupon.entity.js';
import { Message } from '#common/entities/message.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Payment } from '#common/entities/payment.entity.js';
import { Product } from '#common/entities/product.entity.js';
import { Refund } from '#common/entities/refund.entity.js';
import {
  getOrderExpiredMessageKey,
  getOrderPaidMessageKey,
} from '#modules/orders/messages/helpers/order-message-keys.js';
import type { OrderStatusCount } from '#modules/orders/orders.dto.js';
import { REFUND_REASON_BY_ORDER_STATUS } from '#modules/payments/events/payment-events.constants.js';

import {
  createOrder,
  getOrder,
  getOrderStatusCounts,
  getUnpaidOrderCount,
  listOrders,
  requestCouponChange,
  requestOrderCancel,
  requestPayment,
  startPayment,
} from '../support/api/orders-api.js';
import { PaymentEventType } from '../support/api/payment-webhooks.constants.js';
import { sendSignedPaymentEvent } from '../support/api/payment-webhooks.js';
import { startTestApp } from '../support/app/test-app.js';
import type { TestApp } from '../support/app/test-app.types.js';
import { moveOrderBeforePaymentWindowEnd, moveOrderPastPaymentWindow } from '../support/database/database-time.js';
import { FakePaymentStatus } from '../support/fakes/fake-payment-provider.constants.js';
import {
  CANCEL_COUPON_CODE,
  CUSTOMER_EMAIL,
  CUSTOMER_ID,
  EDIT_COUPON_CODE,
  ORDER_ITEMS,
  PRODUCT_ID,
  PROVIDER,
  WINDOW_END_MARGIN_SECONDS,
} from './03-lazy-expiry.constants.js';

describe('03 lazy expiry', () => {
  let testApp: TestApp;
  const expiredOrderIds: string[] = [];

  before(async () => {
    testApp = await startTestApp();
  });

  after(async () => {
    await testApp?.close();
  });

  beforeEach(() => {
    for (const fakeProvider of Object.values(testApp.paymentProviders)) {
      fakeProvider.reset();
    }
  });

  async function findStock(): Promise<number> {
    const product = await testApp.dataSource.getRepository(Product).findOneByOrFail({ id: PRODUCT_ID });

    return product.inStock;
  }

  async function findOrderStatus(orderId: string): Promise<OrderStatus> {
    const order = await testApp.dataSource.getRepository(Order).findOneByOrFail({ id: orderId });

    return order.status;
  }

  function countMessages(idempotencyKey: string): Promise<number> {
    return testApp.dataSource.getRepository(Message).countBy({ idempotencyKey });
  }

  async function isCouponUsed(code: string): Promise<boolean> {
    const coupon = await testApp.dataSource.getRepository(Coupon).findOneByOrFail({ customerId: CUSTOMER_ID, code });

    return coupon.expired;
  }

  async function createOverdueOrder(couponCode?: string): Promise<{ orderId: string; stockBefore: number }> {
    const stockBefore = await findStock();
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS, couponCode);

    await moveOrderPastPaymentWindow(testApp.dataSource, order.id);
    expiredOrderIds.push(order.id);

    return { orderId: order.id, stockBefore };
  }

  async function assertExpiredOnce(orderId: string, stockBefore: number): Promise<void> {
    assert.equal(await findOrderStatus(orderId), OrderStatus.Expired);
    assert.equal(await findStock(), stockBefore);
    assert.equal(await countMessages(getOrderExpiredMessageKey(orderId)), 1);
  }

  async function assertConflict(response: Response, code: ErrorCode): Promise<ErrorResponse> {
    const body = (await response.json()) as ErrorResponse;

    assert.equal(response.status, HttpStatus.CONFLICT);
    assert.equal(body.code, code);

    return body;
  }

  function findCount(counts: OrderStatusCount[], status: OrderStatus): number {
    return counts.find((count) => count.status === status)?.count ?? 0;
  }

  it('1. order details expire the order and show it expired', async () => {
    const { orderId, stockBefore } = await createOverdueOrder();
    const order = await getOrder(testApp.baseUrl, CUSTOMER_EMAIL, orderId);

    assert.equal(order.status, OrderStatus.Expired);
    await assertExpiredOnce(orderId, stockBefore);
  });

  it('2. the order list expires the order and lists it expired', async () => {
    const { orderId, stockBefore } = await createOverdueOrder();
    const orders = await listOrders(testApp.baseUrl, CUSTOMER_EMAIL);

    assert.equal(orders.find((order) => order.id === orderId)?.status, OrderStatus.Expired);
    await assertExpiredOnce(orderId, stockBefore);
  });

  it('3. status counts and the unpaid count expire the order and count it expired', async () => {
    const countsBefore = await getOrderStatusCounts(testApp.baseUrl, CUSTOMER_EMAIL);
    const unpaidBefore = await getUnpaidOrderCount(testApp.baseUrl, CUSTOMER_EMAIL);
    const { orderId, stockBefore } = await createOverdueOrder();
    const countsAfter = await getOrderStatusCounts(testApp.baseUrl, CUSTOMER_EMAIL);
    const unpaidAfter = await getUnpaidOrderCount(testApp.baseUrl, CUSTOMER_EMAIL);

    assert.equal(findCount(countsAfter, OrderStatus.Expired), findCount(countsBefore, OrderStatus.Expired) + 1);
    assert.equal(findCount(countsAfter, OrderStatus.New), findCount(countsBefore, OrderStatus.New));
    assert.equal(unpaidAfter.count, unpaidBefore.count);
    await assertExpiredOnce(orderId, stockBefore);
  });

  it('4. a coupon change expires the order and is rejected', async () => {
    const { orderId, stockBefore } = await createOverdueOrder();
    const response = await requestCouponChange(testApp.baseUrl, CUSTOMER_EMAIL, orderId, EDIT_COUPON_CODE);

    await assertConflict(response, ErrorCode.OrderNotEditable);
    await assertExpiredOnce(orderId, stockBefore);
    assert.equal(await isCouponUsed(EDIT_COUPON_CODE), false);
  });

  it('5. a cancel expires the order, is rejected and keeps the coupon used', async () => {
    const { orderId, stockBefore } = await createOverdueOrder(CANCEL_COUPON_CODE);
    const response = await requestOrderCancel(testApp.baseUrl, CUSTOMER_EMAIL, orderId);

    await assertConflict(response, ErrorCode.InvalidStatusTransition);
    await assertExpiredOnce(orderId, stockBefore);
    assert.equal(await isCouponUsed(CANCEL_COUPON_CODE), true);
  });

  it('6. a payment request expires the order and is rejected without a payment', async () => {
    const { orderId, stockBefore } = await createOverdueOrder();
    const response = await requestPayment(testApp.baseUrl, CUSTOMER_EMAIL, orderId, PROVIDER);
    const body = await assertConflict(response, ErrorCode.OrderNotPayable);

    assert.equal((body.details as { reason: string }).reason, ERROR_DETAIL_REASON.InvalidStatus);
    assert.equal(await testApp.dataSource.getRepository(Payment).countBy({ orderId }), 0);
    await assertExpiredOnce(orderId, stockBefore);
  });

  async function assertLateSuccessRefunded(orderId: string, paymentId: string): Promise<void> {
    const refunds = await testApp.dataSource.getRepository(Refund).findBy({ paymentId });
    const payment = await testApp.dataSource.getRepository(Payment).findOneByOrFail({ id: paymentId });

    assert.equal(payment.status, PaymentStatus.Succeeded);
    assert.deepEqual(
      refunds.map((refund) => refund.reason),
      [REFUND_REASON_BY_ORDER_STATUS[OrderStatus.Expired]],
    );
    assert.equal(await countMessages(getOrderPaidMessageKey(orderId)), 0);
  }

  async function sendLateSuccess(paymentId: string): Promise<void> {
    const providerPayment = testApp.paymentProviders[PROVIDER].getPaymentByReference(paymentId);
    const response = await sendSignedPaymentEvent(testApp.baseUrl, PROVIDER, PaymentEventType.Succeeded, {
      ...providerPayment,
      status: FakePaymentStatus.Succeeded,
    });

    assert.equal(response.status, HttpStatus.OK);
  }

  it('7. a late success expires the order and is refunded', async () => {
    const stockBefore = await findStock();
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);
    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);
    await moveOrderPastPaymentWindow(testApp.dataSource, order.id);
    expiredOrderIds.push(order.id);
    await sendLateSuccess(paymentId);

    await assertExpiredOnce(order.id, stockBefore);
    await assertLateSuccessRefunded(order.id, paymentId);
  });

  it('8. a success after the job expired the order is refunded', async () => {
    const stockBefore = await findStock();
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);
    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);
    const paymentId = checkout.payment?.id;

    assert.ok(paymentId);
    await moveOrderPastPaymentWindow(testApp.dataSource, order.id);
    assert.ok((await testApp.orderExpiryJob.expireDueOrders()) >= 1);
    await sendLateSuccess(paymentId);

    await assertExpiredOnce(order.id, stockBefore);
    await assertLateSuccessRefunded(order.id, paymentId);
  });

  it('9. the expiry job finds nothing left by the requests and sends no second message', async () => {
    assert.equal(await testApp.orderExpiryJob.expireDueOrders(), 0);

    for (const orderId of expiredOrderIds) {
      assert.equal(await countMessages(getOrderExpiredMessageKey(orderId)), 1);
    }
  });

  it('10. an order just inside its 10 minutes is not expired', async () => {
    const order = await createOrder(testApp.baseUrl, CUSTOMER_EMAIL, ORDER_ITEMS);

    await moveOrderBeforePaymentWindowEnd(testApp.dataSource, order.id, WINDOW_END_MARGIN_SECONDS);

    assert.equal((await getOrder(testApp.baseUrl, CUSTOMER_EMAIL, order.id)).status, OrderStatus.New);

    const checkout = await startPayment(testApp.baseUrl, CUSTOMER_EMAIL, order.id, PROVIDER);

    assert.equal(checkout.payment?.status, PaymentStatus.Pending);
    assert.equal(await findOrderStatus(order.id), OrderStatus.New);
  });
});
