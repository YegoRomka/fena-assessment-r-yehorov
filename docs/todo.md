# TODO

Deferred work. Each item says what to do and why. Sections are in the order of work agreed on 2026-12-10.

## 1. Frontend (brief 7.1–7.5)

Only the health page exists. Needed: catalogue, order creation with items and coupon, order list and details, payment through the checkout page and return by `payment_id`, payment cancel, order cancel, refund.

## 2. Automated tests (brief 8.5)

Only products and health are covered. Scope is chosen by the user from `docs/test-cases.md`.

## 3. Documentation (brief 8.2–8.7)

Setup instructions in the README, architecture diagram (implemented, simulated, needed for production), key decisions and known limitations, production readiness, AI log.

## Known gaps: implement if time allows, otherwise document as limitations

### Webhook amount check

Compare the amount and currency in a payment webhook with our payment (risk in `docs/assumptions.md`, Orders).

### Customer order counters

`completedOrdersCount` and `abandonedOrdersCount` are computed from orders (assumptions, Data model), but nothing computes or returns them; `GET /customers/me` could return them.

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

### Catalogue search load

Search requests the API on every change of the query (300 ms debounce), from the first letter. Fine for a small catalogue. With many products, send the request from 3 characters and make search cheaper on the server (for example a trigram index on the product name, or full-text search).

### Messages worker throughput

One worker sends at most 100 messages a minute. Add an alert on queue lag and a way to catch up; see the risk in `docs/assumptions.md` (Notifications).
