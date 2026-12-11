# Message delivery retries

**Goal.** A temporary mail failure is retried with a growing delay, a permanent one fails at once, retries end after 3 attempts, and a lost response never sends a message twice.

**Level.** int.

**Data.** C001; any order that queues a message.

**Control.** Fake mail provider: `sendFailure = none | temporary | permanent | lost_response`. The messages job runs through `dispatchPendingMessages` after moving `next_attempt_at` into the past.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | `temporary`; run the job | Attempts 1; Pending; `next_attempt_at` ≈ now + 60 s; reason `provider_unavailable` |
| 2 | Run again before `next_attempt_at` | Not picked up |
| 3 | Move the time; run | Attempts 2; `next_attempt_at` ≈ now + 120 s |
| 4 | `none`; move the time; run | Sent; `last_error` and reason cleared |
| 5 | New message; `temporary` three times | Failed after attempt 3 |
| 6 | New message; `permanent` | Failed after attempt 1, reason `recipient_rejected` |
| 7 | New message; `lost_response`, then `none` | The provider stores the mail, the job sees a failure and retries with the same idempotency key (the message id); the provider holds one mail; message Sent |
| 8 | Request the same message twice (same key, for example `order:{id}:paid`) | One message row |
| 9 | A failed message | Order and payment unchanged |

## Cases

I3, I4, I5, I6, I16.
