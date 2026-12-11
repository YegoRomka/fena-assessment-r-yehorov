# Lazy expiry

**Goal.** An order past its 10 minutes is expired by whoever touches it first, before the expiry job runs, with the same side effects as the job (ADR 0004).

**Level.** int.

**Data.** C001; P001 ×1; coupon ALLITEMS10. A fresh order for every row.

**Control.** The expiry job is not run. `created_at` is moved 10 minutes back right before the action.

## Steps

After every row: order Expired in the database; stock returned; ALLITEMS10 still used; one message `order:{id}:expired`.

| # | Action | Expected response |
|---|---|---|
| 1 | `GET /orders/:id` | 200, status Expired |
| 2 | `GET /orders` | The order listed as Expired |
| 3 | `GET /orders/status-counts`, `GET /orders/unpaid-count` | Counted as abandoned, not as unpaid |
| 4 | `PUT /orders/:id/coupon` | `ORDER_NOT_EDITABLE` |
| 5 | `POST /orders/:id/cancel` | `INVALID_STATUS_TRANSITION`; coupon not returned |
| 6 | `POST /orders/:id/payments/create` | `ORDER_NOT_PAYABLE`, `invalid_status`; no payment row |
| 7 | Order with a Pending payment; webhook "succeeded" | 2xx; payment Succeeded; automatic refund `order_expired` created in the same transaction |
| 8 | Order already Expired by the job; webhook "succeeded" | Same as step 7 |
| 9 | Order 9 minutes 59 seconds old; every action above | No expiry; normal behaviour |
| 10 | Rows 1–7, then run the expiry job | Job finds nothing; no second message |

## Cases

F5, F10, F11, F12, G8, K8.
