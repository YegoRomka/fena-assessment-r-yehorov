# Worker crash recovery

**Goal.** When a worker stops in the middle of a batch, the work is picked up later by any replica and nothing is lost or done twice.

**Level.** int.

**Data.** C001; P003 ×1 per order.

**Control.**

- Payments and refunds: a crash after the lease is simulated by calling `leaseDuePayments` or `leaseDueRefunds` and not processing the rows; the end of the lease by moving `next_attempt_at` into the past.
- Messages: the job gets a mail provider wrapper that sends every message but, after the first one, returns a result the database cannot store (a failure reason longer than its column), as if the worker stopped after the send and before it stored the result. Other due messages are moved an hour ahead first.
- Expiry: `OrderExpiryService.expireDueOrders` runs in a transaction that throws before commit.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | Due payment, succeeded at the provider; `leaseDuePayments`; not processed | `next_attempt_at` ≈ now + 60 s; another lease does not take it; payment Pending |
| 2 | Move `next_attempt_at` past the lease; run the check twice | Payment Succeeded; order Paid; one "paid" message |
| 3 | Same as 1–2 for a customer refund | Refund Succeeded; order Refunded; one "refunded" message |
| 4 | Batch of 3 messages; all 3 reach the provider, only the first result is stored | First Sent; the other 2 Pending, attempts 1, `next_attempt_at` ≈ now + lease; the provider holds 3 mails; a run before the end of the lease takes nothing; after the lease the next run sends them again: all Sent, attempts 2, still one mail per message at the provider (same idempotency key) |
| 5 | 3 overdue orders; expiry throws before commit | Rolled back: orders New, stock still reserved, no messages; the next two runs expire each order once and return the stock once |
