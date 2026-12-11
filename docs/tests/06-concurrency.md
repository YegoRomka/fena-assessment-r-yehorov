# Concurrency

**Goal.** Concurrent requests, events and job runs leave the data consistent: no oversold stock, no coupon used twice, no order in two final states, no lost payment, no double side effect.

**Level.** int.

**Data.** Per race, below.

**Control.**

- Both sides of a race are started together with `Promise.all`; jobs run one pass through their public methods (`expireDueOrders`, `reconcileDuePayments`, `leaseDuePayments`, `leaseDueRefunds`, `dispatchPendingMessages`).
- Races 1–3 and 5–11 repeat 5 times; the outcome is checked against the invariant, which holds for either order of the two sides. Stock and Alice's coupons are reset before each round.
- The replica races (12–14) use 30 rows, more than one batch of 20, so the second replica has work to take. Due rows left by earlier races are moved an hour ahead first.

## Races

| # | Race | Data | Expected |
|---|---|---|---|
| 1 | Two orders take the last unit | C001 and C002, P007 ×1 | One created, the other `INSUFFICIENT_STOCK`; stock 0, never −1 |
| 2 | Two orders use the same coupon | C001, ALLITEMS10, two requests | One created, the other `COUPON_ALREADY_USED` |
| 3 | Two clicks on Pay | New order, `mock_a` twice | One payment row; both responses return it; one provider call per idempotency key |
| 4 | Pay with B while A is in progress | Pending `mock_a` payment | `ORDER_NOT_PAYABLE`, `payment_in_progress`; one payment row |
| 5 | Success and expiry after the window | Pending payment; `created_at` 10 minutes back; webhook "succeeded" and the expiry job together | Expired either way (the webhook expires the order itself when it comes first); automatic refund `order_expired`; payment Succeeded; one "expired" message, no "paid" message |
| 6 | Success and customer cancel | Pending payment; webhook and cancel together | Either Paid and cancel `INVALID_STATUS_TRANSITION`, or Canceled with an automatic refund `order_canceled` |
| 7 | Cancel and expiry | Order with ALLITEMS10; `created_at` 10 minutes back; cancel and job together | Order Expired either way: by the cancel request itself (G8) or by the job; cancel `INVALID_STATUS_TRANSITION`; coupon not returned; stock returned once; one "expired" message, no "canceled" message |
| 8 | Coupon change and cancel | Order with FURNITUR20; change to ALLITEMS10 and cancel together | One waits for the other; after both: order Canceled, both coupons unused |
| 9 | Two succeeded payments | Order paid; a second payment row is inserted directly (the API allows one Pending payment per order) and its success arrives | Order Paid once, one "paid" message; the second payment refunded automatically, `duplicate_payment` |
| 10 | Webhook and payment check for one payment | Webhook "succeeded" and `reconcileDuePayments` with `next_attempt_at` in the past | Applied once: one event row, one "paid" message, no refund |
| 11 | Refund requested twice | Paid order, two refund requests | One refund; the other `REFUND_IN_PROGRESS` |
| 12 | Two worker replicas expire | 30 overdue orders; two `expireDueOrders` calls together | Every order Expired once; stock returned once per order; one message per order |
| 13 | Two worker replicas check payments and refunds | 30 due payments; two `leaseDuePayments` together; the same for refunds | Every row leased by one replica only |
| 14 | Two worker replicas send messages | 30 Pending messages; two `dispatchPendingMessages` together | Every message Sent after one attempt; one mail per message at the provider |

## Cases

C9, C13, D7, D13, E5, F6, F7, G6, H5, I7, K7.
