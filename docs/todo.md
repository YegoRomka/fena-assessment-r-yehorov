# TODO

Deferred work. Each item says what to do and why.

## Simplify `StockService.replaceStockReservation`

`apps/backend/src/modules/stock/stock.service.ts`

- Extract a pure function `diffStockReservation(currentLines, nextLines)` that returns `{ productId, quantityDelta, inOrder }[]` sorted by product id.
- Public methods: `reserveStock(manager, currency, lines)` for create, `replaceStockReservation(manager, currency, currentLines, nextLines)` for replacing items, `releaseReservedStock(manager, lines)` for cancel.
- Inside `replaceStockReservation`, a plain loop over the diff: `takeProductStock(quantityDelta)` with the product snapshot for items of the order, `increaseProductStock(quantity)` for removed ones.
- Keep a single pass in product id order. Releasing everything and then reserving again locks product rows in a different order in concurrent transactions and can deadlock (PostgreSQL aborts one of them with a 500).

## Messages worker throughput

One worker sends at most 100 messages a minute. Add an alert on queue lag and a way to catch up; see the risk in `docs/assumptions.md` (Notifications).

## Orders with a zero total

An order with a 100% coupon should be paid at once, without the provider, and its refund should move it to refunded at once (`docs/assumptions.md`, Coupons). For now a payment cannot be started for such an order: the API rejects it with `ORDER_NOT_PAYABLE`.

## Refund events from providers

`apps/backend/src/modules/payments/payment-events.service.ts`

Refund webhooks are only logged (`not handled yet`). Record them like payment events and move the refund to its final status; until then a refund stays pending.
