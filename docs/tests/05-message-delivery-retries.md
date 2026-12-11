# Message delivery retries

**Goal.** A temporary mail failure is retried with a growing delay, retries end after 3 attempts, and a message requested twice is stored once.

**Level.** int.

**Data.** C001; P003 ×1. The target of each step is the "order created" message of a new order.

**Control.**

- Fake mail provider (in-process HTTP server): `sendFailure = none | temporary (503)`.
- The messages job runs one pass through `MessageSendingJob.dispatchPendingMessages()` after moving `next_attempt_at` of the target message into the past.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | `temporary`; run the job | Attempts 1; Pending; `next_attempt_at` ≈ now + 60 s; reason `provider_unavailable`; error recorded |
| 2 | `temporary`, then `none`; run again before `next_attempt_at` | Not picked up: attempts 1, nothing at the provider |
| 3 | `temporary` twice, then `none` | After 2 attempts `next_attempt_at` ≈ now + 120 s; then Sent, attempts 3, error and reason cleared; one mail at the provider |
| 4 | `temporary` on every attempt | Failed after attempt 3, reason `provider_unavailable`; a further run changes nothing |
| 5 | Request the same message twice (same key `order:{id}:paid`) | One message row |

How the provider's answers map to temporary and permanent failures, and a response lost on the network, depend on the mail provider; they are covered by contract tests of a real mail adapter ([todo](../todo.md#4-contract-tests-of-provider-adapters)). A permanent failure as the customer sees it is in [13-resend-failed-messages](13-resend-failed-messages.md).

## Cases

I3, I5, I6.
