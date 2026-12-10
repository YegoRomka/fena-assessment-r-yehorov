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

## Second mock payment provider

ADR 0004 asks for a mock that acts as more than one provider, to show switching providers after a failure. The mock serves one provider now; add a second one (another instance with its own port, keys and webhook secret, or a path prefix).
