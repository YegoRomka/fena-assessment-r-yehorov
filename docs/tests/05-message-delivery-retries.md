# Message delivery retries

**Goal.** A temporary mail failure is retried with a growing delay, a permanent one fails at once, retries end after 3 attempts, and a lost response never sends a message twice.

**Level.** int.

**Data.** C001; P003 ×1. The target of each step is the "order created" message of a new order.

**Control.**

- Fake mail provider (in-process HTTP server): `sendFailure = none | temporary (503) | permanent (422) | rejected (400) | lost_response`. With `lost_response` it stores the mail under the idempotency key (the message id), then drops the connection.
- The messages job runs one pass through `MessageSendingJob.dispatchPendingMessages()` after moving `next_attempt_at` of the target message into the past.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | `temporary`; run the job | Attempts 1; Pending; `next_attempt_at` ≈ now + 60 s; reason `provider_unavailable`; error recorded |
| 2 | `temporary`, then `none`; run again before `next_attempt_at` | Not picked up: attempts 1, nothing at the provider |
| 3 | `temporary` twice, then `none` | After 2 attempts `next_attempt_at` ≈ now + 120 s; then Sent, attempts 3, error and reason cleared; one mail at the provider |
| 4 | `temporary` on every attempt | Failed after attempt 3, reason `provider_unavailable`; a further run changes nothing |
| 5 | `permanent` (422) and `rejected` (400) | Failed after attempt 1 with `recipient_rejected` and `internal`; the order stays New |
| 6 | `lost_response`, then `none` | The job sees a failure and retries with the same key; the provider holds one mail; message Sent |
| 7 | Request the same message twice (same key `order:{id}:paid`) | One message row |

## Cases

I3, I4, I5, I6, I16.
