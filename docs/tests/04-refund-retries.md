# Refund retries

**Goal.** A customer refund that fails leaves the order Paid and can be requested again; a refund the provider could not be reached for is not lost; an automatic refund is retried at most 3 times; a lost result is found by the refund check.

**Level.** int.

**Data.** C002; P002 ×1.

**Control.**

- Fake payment provider: refund endpoints (create with an idempotency key, get); `refundCreateFailure = none | error | lost_response | rejected`; `completeRefund(reference, status)` sets the result at the provider; refund webhooks are signed and sent by the test, so "webhook lost" means the test does not send it.
- The refund check runs one pass through `RefundReconciliationJob.reconcileDueRefunds()` after moving `next_attempt_at` into the past. The API call gives the check a grace of 30 seconds; automatic retries wait 30 seconds.
- An automatic refund is made by canceling an order and then sending a successful payment webhook for it (reason `order_canceled`).

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | Paid order; request a refund; the provider fails it (webhook) | Refund Pending, reason `customer_request`; then Failed with the provider reason; order Paid |
| 2 | Same as 1, then request again; the provider succeeds it (webhook) | Two rows: Failed, Succeeded; order Refunded; message `order:{id}:refunded` once; stock not restored |
| 3 | Refund succeeds; the same event is delivered twice, then a new event with the same result | One Succeeded row; order Refunded; one message |
| 4 | Refund succeeds at the provider, no webhook; run the check before and after the grace | Before: refund Pending; after: Succeeded, order Refunded |
| 5 | Provider unreachable (`error`) or create response lost (`lost_response`); request a refund | 200 with the refund Pending, no provider id; the check creates it at the provider with the same key: one refund at the provider; its result is applied by the next check |
| 6 | The provider rejects the refund (409) | Refund Failed at once with the provider code; order Paid; a new request is accepted |
| 7 | Automatic refund; the provider rejects it | Attempt 1 Failed; a new automatic row, due in 30 seconds; order Canceled |
| 8 | Keeps rejecting | Exactly 3 rows, all Failed; no fourth; no `payment:{id}:refunded` message; order Canceled |
| 9 | Automatic refund rejected once, then succeeds | Rows Failed, Succeeded; message `payment:{id}:refunded` once; order Canceled |

## Cases

H3, H6, H8, H9, H10.
