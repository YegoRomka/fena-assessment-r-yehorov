import 'reflect-metadata';

import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { ErrorCode, OrderStatus } from '@orders/shared';

import { Coupon } from '#common/entities/coupon.entity.js';
import { Message } from '#common/entities/message.entity.js';
import { Order } from '#common/entities/order.entity.js';
import { Product } from '#common/entities/product.entity.js';
import { escapeHtml } from '#common/helpers/escape-html.js';
import { formatMailDate } from '#modules/orders/messages/helpers/order-mail-rendering.js';
import { getOrderCreatedMessageKey } from '#modules/orders/messages/helpers/order-message-keys.js';
import type { OrderDetails } from '#modules/orders/orders.dto.js';

import {
  createOrder,
  previewOrder,
  readErrorCode,
  requestOrderPreview,
  sendOrderCreate,
} from '../support/orders-api.js';
import { startTestApp } from '../support/test-app.js';
import type { TestApp } from '../support/test-app.types.js';
import {
  ALICE,
  B1,
  B2,
  B3_CAROL_TOTAL_MINOR,
  B3_DANIEL_TOTAL_MINOR,
  B4,
  B5,
  B6,
  B9,
  B10_COUPON_CODE,
  B15,
  B16_COUPON_CODE,
  B19,
  BACKORDER_ITEMS,
  BOB,
  BOB_COUPON_CODE,
  CAROL_EMAIL,
  COUPON_ITEMS,
  DANIEL,
  EUR,
  EUR_ONLY_ITEMS,
  FORBIDDEN_BODY_FIELDS,
  GB,
  GBP,
  GBP_ONLY_ITEMS,
  IE,
  LAPTOP_ITEMS,
  LAST_UNIT,
  MAX_ORDER_ITEMS,
  MIXED_ITEMS,
  NO_DISCOUNT_MINOR,
  OUT_OF_RANGE_QUANTITIES,
  PRE_ORDER_ITEMS,
  REPEATED_PRODUCT_ITEMS,
  SOLD_OUT_ITEMS,
  TWO_LAST_UNITS_ITEMS,
  UNKNOWN_COUPON_CODE,
  UNKNOWN_EMAIL,
  UNKNOWN_PRODUCT_ID,
  UNPRICED_ITEMS,
  USED_COUPON_CODE,
} from './b-c-order-creation.constants.js';

describe('B, C order creation', () => {
  let testApp: TestApp;

  before(async () => {
    testApp = await startTestApp();
  });

  after(async () => {
    await testApp?.close();
  });

  async function findStock(productId: string): Promise<number> {
    return (await testApp.dataSource.getRepository(Product).findOneByOrFail({ id: productId })).inStock;
  }

  async function isCouponUsed(customerId: string, code: string): Promise<boolean> {
    return (await testApp.dataSource.getRepository(Coupon).findOneByOrFail({ customerId, code })).expired;
  }

  async function releaseCoupon(customerId: string, code: string): Promise<void> {
    await testApp.dataSource.getRepository(Coupon).update({ customerId, code }, { expired: false });
  }

  function lineDiscounts(order: OrderDetails): number[] {
    return order.items.map((item) => item.discountMinor);
  }

  async function assertCreateRejected(email: string, body: Record<string, unknown>, code: ErrorCode): Promise<void> {
    const response = await sendOrderCreate(testApp.baseUrl, email, body);

    assert.equal(response.ok, false);
    assert.equal(await readErrorCode(response), code);
  }

  it('B1. one item without a coupon', async () => {
    const stockBefore = await findStock(B1.items[0].productId);
    const order = await createOrder(testApp.baseUrl, ALICE.email, B1.items);

    assert.equal(order.status, OrderStatus.New);
    assert.equal(order.currency, GBP);
    assert.equal(order.deliveryCountry, GB.country);
    assert.equal(order.vatRatePercentage, GB.vatRatePercentage);
    assert.deepEqual(order.totals, B1.totals);
    assert.equal(await findStock(B1.items[0].productId), stockBefore - B1.items[0].quantity);
  });

  it('B2. several items with different quantities', async () => {
    const stocksBefore = await Promise.all(B2.items.map((item) => findStock(item.productId)));
    const order = await createOrder(testApp.baseUrl, BOB.email, B2.items);

    assert.equal(order.currency, EUR);
    assert.equal(order.vatRatePercentage, IE.vatRatePercentage);
    assert.deepEqual(
      order.items.map((item) => item.vatMinor),
      B2.lineVatMinor,
    );
    assert.deepEqual(order.totals, B2.totals);

    for (const [index, item] of B2.items.entries()) {
      assert.equal(await findStock(item.productId), stocksBefore[index] - item.quantity);
    }
  });

  it('B3. VAT comes from the country and prices from the currency', async () => {
    const carolOrder = await createOrder(testApp.baseUrl, CAROL_EMAIL, B1.items);
    const danielOrder = await createOrder(testApp.baseUrl, DANIEL.email, B1.items);

    assert.deepEqual(
      [carolOrder.deliveryCountry, carolOrder.currency, carolOrder.totals.totalMinor],
      [GB.country, EUR, B3_CAROL_TOTAL_MINOR],
    );
    assert.deepEqual(
      [danielOrder.deliveryCountry, danielOrder.currency, danielOrder.totals.totalMinor],
      [IE.country, GBP, B3_DANIEL_TOTAL_MINOR],
    );
  });

  it('B4. a coupon for all products discounts every line', async () => {
    await releaseCoupon(ALICE.id, B4.couponCode);

    const order = await createOrder(testApp.baseUrl, ALICE.email, COUPON_ITEMS, B4.couponCode);

    assert.deepEqual(lineDiscounts(order), B4.lineDiscountMinor);
  });

  it('B5. a category coupon discounts only its category', async () => {
    await releaseCoupon(ALICE.id, B5.couponCode);

    const order = await createOrder(testApp.baseUrl, ALICE.email, COUPON_ITEMS, B5.couponCode);

    assert.deepEqual(lineDiscounts(order), B5.lineDiscountMinor);
  });

  it('B6. a coupon for the category "other" discounts only that category', async () => {
    const order = await createOrder(testApp.baseUrl, DANIEL.email, B6.items, B6.couponCode);

    assert.deepEqual(lineDiscounts(order), B6.lineDiscountMinor);
  });

  it('B7. a category coupon without a matching item is accepted and used', async () => {
    await releaseCoupon(ALICE.id, B5.couponCode);

    const order = await createOrder(testApp.baseUrl, ALICE.email, LAPTOP_ITEMS, B5.couponCode);

    assert.equal(order.totals.discountMinor, NO_DISCOUNT_MINOR);
    assert.equal(order.coupon?.code, B5.couponCode);
    assert.equal(await isCouponUsed(ALICE.id, B5.couponCode), true);
  });

  it('B9. the same code gives each customer their own terms', async () => {
    const aliceOrder = await createOrder(testApp.baseUrl, ALICE.email, LAPTOP_ITEMS, B9.couponCode);

    assert.equal(await isCouponUsed(BOB.id, B9.couponCode), false);

    const bobOrder = await createOrder(testApp.baseUrl, BOB.email, LAPTOP_ITEMS, B9.couponCode);

    assert.equal(aliceOrder.totals.discountMinor, B9.aliceDiscountMinor);
    assert.equal(bobOrder.totals.discountMinor, B9.bobDiscountMinor);
  });

  it('B10. the coupon is used only when the order is created', async () => {
    await assertCreateRejected(
      ALICE.email,
      { items: SOLD_OUT_ITEMS, couponCode: B10_COUPON_CODE },
      ErrorCode.InsufficientStock,
    );
    assert.equal(await isCouponUsed(ALICE.id, B10_COUPON_CODE), false);

    await createOrder(testApp.baseUrl, ALICE.email, LAPTOP_ITEMS, B10_COUPON_CODE);

    assert.equal(await isCouponUsed(ALICE.id, B10_COUPON_CODE), true);
  });

  it('B11. the order keeps a snapshot of products, coupon and VAT', async () => {
    await releaseCoupon(ALICE.id, B4.couponCode);

    const order = await createOrder(testApp.baseUrl, ALICE.email, COUPON_ITEMS, B4.couponCode);
    const products = await testApp.dataSource
      .getRepository(Product)
      .findBy(COUPON_ITEMS.map((item) => ({ id: item.productId })));
    const coupon = await testApp.dataSource
      .getRepository(Coupon)
      .findOneByOrFail({ customerId: ALICE.id, code: B4.couponCode });

    for (const item of order.items) {
      const product = products.find((candidate) => candidate.id === item.productId);

      assert.ok(product);
      assert.deepEqual(
        [item.name, item.category, item.unitPriceMinor],
        [product.name, product.category, product.gbpMinor],
      );
    }

    assert.deepEqual(order.coupon, {
      code: coupon.code,
      discountPercentage: coupon.discountPercentage,
      category: coupon.category,
    });
    assert.equal(order.vatRatePercentage, GB.vatRatePercentage);
  });

  it('B12. the last unit can be ordered and leaves stock at zero', async () => {
    await testApp.dataSource.getRepository(Product).update({ id: LAST_UNIT.productId }, { inStock: LAST_UNIT.stock });
    await createOrder(testApp.baseUrl, ALICE.email, [{ productId: LAST_UNIT.productId, quantity: LAST_UNIT.stock }]);

    assert.equal(await findStock(LAST_UNIT.productId), LAST_UNIT.soldOutStock);
  });

  it('B13–B14. selling out of stock is allowed and takes stock below zero', async () => {
    for (const items of [PRE_ORDER_ITEMS, BACKORDER_ITEMS]) {
      const [item] = items;
      const stockBefore = await findStock(item.productId);

      await createOrder(testApp.baseUrl, ALICE.email, items);

      assert.equal(await findStock(item.productId), stockBefore - item.quantity);
    }
  });

  it('B15. rounding of discount and VAT, in GB and IE', async () => {
    await releaseCoupon(ALICE.id, B15.gb.couponCode);

    const gbOrder = await createOrder(testApp.baseUrl, ALICE.email, B15.items, B15.gb.couponCode);

    await releaseCoupon(DANIEL.id, B15.ie.couponCode);

    const ieOrder = await createOrder(testApp.baseUrl, DANIEL.email, B15.items, B15.ie.couponCode);

    assert.deepEqual(gbOrder.totals, B15.gb.totals);
    assert.deepEqual(ieOrder.totals, B15.ie.totals);
  });

  it('B16. a repeated create request creates a second order and rejects the used coupon', async () => {
    await releaseCoupon(ALICE.id, B16_COUPON_CODE);

    const firstOrder = await createOrder(testApp.baseUrl, ALICE.email, LAPTOP_ITEMS);
    const secondOrder = await createOrder(testApp.baseUrl, ALICE.email, LAPTOP_ITEMS);

    assert.notEqual(secondOrder.id, firstOrder.id);

    await createOrder(testApp.baseUrl, ALICE.email, LAPTOP_ITEMS, B16_COUPON_CODE);
    await assertCreateRejected(
      ALICE.email,
      { items: LAPTOP_ITEMS, couponCode: B16_COUPON_CODE },
      ErrorCode.CouponAlreadyUsed,
    );
  });

  it('B18. creation queues the "order created" message with items, totals and deadline', async () => {
    const order = await createOrder(testApp.baseUrl, ALICE.email, B1.items);
    const message = await testApp.dataSource
      .getRepository(Message)
      .findOneByOrFail({ idempotencyKey: getOrderCreatedMessageKey(order.id) });

    assert.ok(order.expiresAt);
    assert.equal(message.recipient, ALICE.email);
    assert.ok(message.subject.includes(String(order.number)));
    assert.ok(message.body.includes(escapeHtml(order.items[0].name)));
    assert.ok(message.body.includes(formatMailDate(new Date(order.expiresAt))));
  });

  it('B19. the preview prices available items like the order and lists the rest', async () => {
    await releaseCoupon(ALICE.id, B19.couponCode);

    const stocksBefore = await Promise.all(B19.availableItems.map((item) => findStock(item.productId)));
    const preview = await previewOrder(
      testApp.baseUrl,
      ALICE.email,
      [...B19.availableItems, ...B19.unavailableItems],
      B19.couponCode,
    );

    assert.deepEqual(
      preview.unavailableItems.map((item) => [item.productId, item.code]),
      [
        [B19.unavailableItems[0].productId, ErrorCode.ProductPriceUnavailable],
        [B19.unavailableItems[1].productId, ErrorCode.InsufficientStock],
        [B19.unavailableItems[2].productId, ErrorCode.ProductNotFound],
      ],
    );
    assert.deepEqual(await Promise.all(B19.availableItems.map((item) => findStock(item.productId))), stocksBefore);
    assert.equal(await isCouponUsed(ALICE.id, B19.couponCode), false);

    const order = await createOrder(testApp.baseUrl, ALICE.email, B19.availableItems, B19.couponCode);

    assert.deepEqual(preview.totals, order.totals);

    for (const couponCode of [USED_COUPON_CODE, UNKNOWN_COUPON_CODE]) {
      const response = await requestOrderPreview(testApp.baseUrl, ALICE.email, B19.availableItems, couponCode);

      assert.equal(response.ok, false, couponCode);
    }
  });

  it('C1. an unknown customer email is rejected', async () => {
    await assertCreateRejected(UNKNOWN_EMAIL, { items: B1.items }, ErrorCode.CustomerNotFound);
  });

  it('C2, C3, C14, C16. invalid items are rejected', async () => {
    const tooManyItems = Array.from({ length: MAX_ORDER_ITEMS + 1 }, (_, index) => ({
      productId: `${UNKNOWN_PRODUCT_ID}-${index}`,
      quantity: 1,
    }));
    const invalidItemLists = [
      [],
      ...OUT_OF_RANGE_QUANTITIES.map((quantity) => [{ productId: B1.items[0].productId, quantity }]),
      REPEATED_PRODUCT_ITEMS,
      tooManyItems,
    ];

    for (const items of invalidItemLists) {
      await assertCreateRejected(ALICE.email, { items }, ErrorCode.ValidationFailed);
    }
  });

  it('C4–C7. unknown, unpriced and unavailable products are rejected', async () => {
    await testApp.dataSource.getRepository(Product).update({ id: LAST_UNIT.productId }, { inStock: LAST_UNIT.stock });

    const cases = [
      { email: ALICE.email, items: [{ productId: UNKNOWN_PRODUCT_ID, quantity: 1 }], code: ErrorCode.ProductNotFound },
      { email: ALICE.email, items: EUR_ONLY_ITEMS, code: ErrorCode.ProductPriceUnavailable },
      { email: BOB.email, items: GBP_ONLY_ITEMS, code: ErrorCode.ProductPriceUnavailable },
      { email: ALICE.email, items: UNPRICED_ITEMS, code: ErrorCode.ProductPriceUnavailable },
      { email: ALICE.email, items: SOLD_OUT_ITEMS, code: ErrorCode.InsufficientStock },
      { email: ALICE.email, items: TWO_LAST_UNITS_ITEMS, code: ErrorCode.InsufficientStock },
    ];

    for (const { email, items, code } of cases) {
      await assertCreateRejected(email, { items }, code);
    }
  });

  it('C8. one unavailable item rejects the order and leaves the other stock unchanged', async () => {
    const stockBefore = await findStock(MIXED_ITEMS[0].productId);
    const orderCountBefore = await testApp.dataSource.getRepository(Order).countBy({ customerId: ALICE.id });

    await assertCreateRejected(ALICE.email, { items: MIXED_ITEMS }, ErrorCode.InsufficientStock);

    assert.equal(await findStock(MIXED_ITEMS[0].productId), stockBefore);
    assert.equal(await testApp.dataSource.getRepository(Order).countBy({ customerId: ALICE.id }), orderCountBefore);
  });

  it('C10–C12. unknown, foreign and used coupons are rejected', async () => {
    const cases = [
      { couponCode: UNKNOWN_COUPON_CODE, code: ErrorCode.CouponNotFound },
      { couponCode: BOB_COUPON_CODE, code: ErrorCode.CouponNotFound },
      { couponCode: USED_COUPON_CODE, code: ErrorCode.CouponAlreadyUsed },
    ];

    for (const { couponCode, code } of cases) {
      await assertCreateRejected(ALICE.email, { items: B1.items, couponCode }, code);
    }
  });

  it('C15. currency and country in the body are rejected', async () => {
    for (const fields of FORBIDDEN_BODY_FIELDS) {
      await assertCreateRejected(ALICE.email, { items: B1.items, ...fields }, ErrorCode.ValidationFailed);
    }
  });
});
