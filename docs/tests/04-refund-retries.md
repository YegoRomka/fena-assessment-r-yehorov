# Refund retries

**Goal.** A customer refund that fails leaves the order Paid; an automatic refund is retried at most 3 times; a lost result is found by the refund check.

**Level.** int.

**Data.** C002; P002 ×1.

**Control.** Fake payment provider: `refundOutcome = succeed | fail`, drop webhooks, provider unreachable for refunds. The refund check runs through `leaseDueRefunds` after moving `next_attempt_at` into the past (the API call has a grace of 30 seconds before the check takes over; automatic retries wait 30 seconds).

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | Paid order; `refundOutcome = fail`; request a refund | Refund Pending; then "failed" webhook: refund Failed; order Paid |
| 2 | Request again with `refundOutcome = succeed` | New refund row; Succeeded; order Refunded; message `order:{id}:refunded` |
| 3 | Webhooks dropped; request a refund; the provider succeeds | Refund Pending; run the refund check: Succeeded; order Refunded |
| 4 | Provider unreachable; request a refund | Refund Pending (not lost); provider recovers; run the check: the refund is created at the provider with the same key and completes |
| 5 | Automatic refund (expired order paid late); `refundOutcome = fail` | Attempt 1 Failed; a new automatic refund row after 30 seconds |
| 6 | Keep failing | At most 3 rows; after the third failure no new row; error logged for manual handling; order unchanged |
| 7 | Same as 5, succeeds on attempt 2 | Two rows: Failed, Succeeded; message `payment:{id}:refunded` once |

## Cases

H3, H8, H9, H10.
