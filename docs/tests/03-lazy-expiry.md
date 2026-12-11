# Lazy expiry

**Goal.** An order past its 10 minutes is expired by whoever touches it first, before the expiry job runs, with the same side effects as the job (ADR 0004).

**Level.** int.

**Data.** C001; P001 ×1; coupon ALLITEMS10 only in the cancel row (Alice's coupons are single-use, and cancel is the only path that could return one). A fresh order for every row.

**Control.** The expiry job is not run unless a row says so; it runs one pass through `OrderExpiryJob.expireDueOrders()`. `created_at` is moved 10 minutes back right before the action.

## Steps

Rows 1–8, after the action: order Expired in the database; stock P001 returned; one message `order:{id}:expired`.

| # | Action | Expected response |
|---|---|---|
| 1 | `GET /orders/:id` | 200, status Expired |
| 2 | `GET /orders` | The order listed as Expired |
| 3 | `GET /orders/status-counts`, `GET /orders/unpaid-count` | Expired count +1, New count and unpaid count unchanged |
| 4 | `PUT /orders/:id/coupon` | 409 `ORDER_NOT_EDITABLE`; the requested coupon stays unused |
| 5 | `POST /orders/:id/cancel` on an order with ALLITEMS10 | 409 `INVALID_STATUS_TRANSITION`; ALLITEMS10 stays used |
| 6 | `POST /orders/:id/payments/create` | 409 `ORDER_NOT_PAYABLE`, `invalid_status`; no payment row |
| 7 | Order with a Pending payment; webhook "succeeded" | 200; payment Succeeded; automatic refund `order_expired`; no "order confirmed" message |
| 8 | Order already Expired by the job; webhook "succeeded" | Same as step 7 |
| 9 | After rows 1–8, run the expiry job | Finds nothing; still one expiry message per order |
| 10 | Order 5 seconds short of its 10 minutes; `GET /orders/:id`, then pay | New; payment Pending |

Row 10 runs last, so its order cannot become due before the job of row 9.

## Cases

F5, F10, F11, F12, G8, K8.
