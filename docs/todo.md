# TODO

Deferred work. Each item says what to do and why. Sections are in the order of work agreed on 2026-12-10.

## 1. Refunds (brief 7.4)

### Customer refund

`POST /orders/:orderId/refunds/create`:

- the order must be paid, otherwise `ORDER_NOT_REFUNDABLE`; a refund in progress gives `REFUND_IN_PROGRESS` (codes exist);
- lock the order first, then create the refund of its succeeded payment;
- call the provider outside the transaction, as when a payment is started; the refund id is the idempotency key and the merchant reference.

### Sending refunds to the provider

Automatic refunds (payment succeeded for a canceled, expired or already paid order) are only inserted as pending and never sent. Worker job:

- select pending refunds without a provider refund id with `FOR UPDATE SKIP LOCKED`, call `createRefund`, store `providerRefundId`;
- a failed automatic refund is retried as a new refund, 3 attempts in total, then logged as an error for manual handling (ADR 0004).

### Refund events from providers

`apps/backend/src/modules/payments/payment-events.service.ts`

Refund webhooks are only logged (`not handled yet`). Record them like payment events (with `refundId`) and move the refund to its final status:

- a customer refund that succeeded moves the order paid → refunded and requests the "order refunded" message;
- an automatic refund leaves the order status unchanged.

## 2. Asynchronous work with providers

### Cancel open payments of canceled and expired orders

Promised in `docs/assumptions.md` (Orders) and ADR 0004: a pending payment of a canceled or expired order is canceled at the provider asynchronously. Worker job: `cancelPaymentAtProvider`, then apply the result under the order lock.

### Reconciliation (ADR 0004)

- Payments and refunds pending longer than a threshold are read from the provider.
- Without a provider id, the create call is repeated with the same idempotency key.
- If the provider is still unavailable, the payment is marked failed and the customer can start a new one.

## 3. Catalogue and messages

- `GET /products` ignores the customer (test cases A1–A3): hide products without a price in the customer's currency and show prices in that currency.
- Messages are sent on created, canceled, paid and expired. Add refunded ("a message on every order status change", assumptions).

## 4. Frontend (brief 7.1–7.5)

Only the health page exists. Needed: catalogue, order creation with items and coupon, order list and details, payment through the checkout page and return by `payment_id`, payment cancel, order cancel, refund.

## 5. Automated tests (brief 8.5)

Only products and health are covered. Scope is chosen by the user from `docs/test-cases.md`.

## 6. Documentation (brief 8.2–8.7)

Setup instructions in the README, architecture diagram (implemented, simulated, needed for production), key decisions and known limitations, production readiness, AI log.

## Known gaps: implement if time allows, otherwise document as limitations

### Orders with a zero total

An order with a 100% coupon should be paid at once, without the provider, and its refund should move it to refunded at once (`docs/assumptions.md`, Coupons). For now a payment cannot be started for such an order: the API rejects it with `ORDER_NOT_PAYABLE`.

### Webhook amount check

Compare the amount and currency in a payment webhook with our payment (risk in `docs/assumptions.md`, Orders).

### Order statement

A statement of the order in any status, as the fallback when a message is not delivered (assumptions, Notifications; ADR 0006). Not implemented.

### Customer order counters

`completedOrdersCount` and `abandonedOrdersCount` are computed from orders (assumptions, Data model), but nothing computes or returns them; there is no customer endpoint.

### Health check status

When the database is down, terminus answers 503, but `AllExceptionsFilter` turns every 5xx `HttpException` into 500 `INTERNAL_ERROR`. Decide whether to pass 503 through.

### Swagger responses

Document the new rejection reasons of `POST /orders/:orderId/payments/create`: `ORDER_NOT_PAYABLE` with `payment_in_progress` for another provider.

### Configuration at startup

Mock provider keys and webhook secrets have hardcoded defaults. Validate required variables at startup and describe it under production readiness.

### Stale build output

`nest build` does not clean `dist`; files of removed modules stay there. Set `deleteOutDir` in `nest-cli.json`.

### Simplify `StockService.replaceStockReservation`

`apps/backend/src/modules/stock/stock.service.ts`

- Extract a pure function `diffStockReservation(currentLines, nextLines)` that returns `{ productId, quantityDelta, inOrder }[]` sorted by product id.
- Public methods: `reserveStock(manager, currency, lines)` for create, `replaceStockReservation(manager, currency, currentLines, nextLines)` for replacing items, `releaseReservedStock(manager, lines)` for cancel.
- Inside `replaceStockReservation`, a plain loop over the diff: `takeProductStock(quantityDelta)` with the product snapshot for items of the order, `increaseProductStock(quantity)` for removed ones.
- Keep a single pass in product id order. Releasing everything and then reserving again locks product rows in a different order in concurrent transactions and can deadlock (PostgreSQL aborts one of them with a 500).

### Messages worker throughput

One worker sends at most 100 messages a minute. Add an alert on queue lag and a way to catch up; see the risk in `docs/assumptions.md` (Notifications).
