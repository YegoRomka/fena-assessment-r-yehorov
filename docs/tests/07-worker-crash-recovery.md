# Worker crash recovery

**Goal.** When a worker stops in the middle of a batch, the work is picked up later by any replica and nothing is lost or done twice.

**Level.** int.

**Data.** C001; several orders with Pending payments, Pending refunds, Pending messages, overdue New orders.

**Control.** A crash is simulated by leasing rows and not processing them, or by throwing inside the batch transaction.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | `leaseDuePayments` leases payments; the batch is not processed | `next_attempt_at` moved 60 s ahead; another run before that leases nothing |
| 2 | Move `next_attempt_at` past the lease; run the check | Payments leased again and applied once |
| 3 | Same as 1–2 for refunds | Refunds leased again and applied once |
| 4 | Messages job throws after sending the first message of a batch | Transaction rolled back: all messages Pending; the next run sends them; the provider holds one copy of the first one (same idempotency key) |
| 5 | Expiry throws in the middle of a batch | Rolled back: orders New, stock unchanged, no messages; the next run expires them once |

## Cases

R1, R2, R3.
