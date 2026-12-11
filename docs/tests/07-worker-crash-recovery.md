# Worker crash recovery

**Goal.** When a worker stops in the middle of a batch, the work is picked up later by any replica and nothing is lost or done twice.

**Level.** int.

**Data.** C001; P003 ×1 per order.

**Control.**

- Payments and refunds: a crash after the lease is simulated by calling `leaseDuePayments` or `leaseDueRefunds` and not processing the rows; the end of the lease by moving `next_attempt_at` into the past.
- Messages: the job gets a mail provider wrapper that sends the first message, then returns a result the database cannot store (a failure reason longer than its column), so the batch transaction throws after one mail has left. Other due messages are moved an hour ahead first.
- Expiry: `OrderExpiryService.expireDueOrders` runs in a transaction that throws before commit.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | Due payment, succeeded at the provider; `leaseDuePayments`; not processed | `next_attempt_at` ≈ now + 60 s; another lease does not take it; payment Pending |
| 2 | Move `next_attempt_at` past the lease; run the check twice | Payment Succeeded; order Paid; one "paid" message |
| 3 | Same as 1–2 for a customer refund | Refund Succeeded; order Refunded; one "refunded" message |
| 4 | Batch of 3 messages; the job throws after sending the first | Rolled back: all Pending, attempts 0; the provider holds 1 mail; the next run sends all 3, attempts 1; the provider holds one mail per message (the first one was not sent twice: same idempotency key) |
| 5 | 3 overdue orders; expiry throws before commit | Rolled back: orders New, stock still reserved, no messages; the next two runs expire each order once and return the stock once |

## Cases

R1, R2, R3.
