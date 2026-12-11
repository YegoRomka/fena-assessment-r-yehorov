# Payment reconciliation

**Goal.** When a webhook or a provider response is lost, or the provider is down, the payment check of the worker finds the real result and applies it; a payment never stays Pending forever.

**Level.** int.

**Data.** C001; P001 ×1. A fresh order for every row.

**Control.** Fake payment provider modes: `createFailure = error | lost_response`, `cancelFails`, and a status change at the provider without a webhook. The test runs one pass of the job with `PaymentReconciliationJob.reconcileDuePayments()`, after moving `next_attempt_at` into the past (the first check is 60 seconds after creation). The state left by an API process that stopped between inserting a payment and the provider response is a Pending row without a provider payment id, inserted by the test.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | No webhook; the payment succeeds at the provider; run the check | Payment Succeeded; order Paid; message `order:{id}:paid` |
| 2 | Same with "failed" and "canceled" at the provider | Payment Failed or Canceled; order New; a new payment can be started |
| 3 | Checkout still open at the provider; run the check | Payment Pending; leased for 60 seconds; a second run at once does not take it |
| 4 | Payment younger than its first check; run the check | Not taken |
| 5 | Provider answers "create payment" with 503 | `PAYMENT_PROVIDER_UNAVAILABLE`; payment Failed `provider_unavailable`; a payment with another provider can be started at once |
| 6 | Provider creates the payment, the response is lost | Same as step 5; the payment at the provider never got a checkout URL to the customer |
| 7 | API stopped after inserting the payment; the provider holds a payment under the same key; run the check | The check repeats "create payment" with the same key; provider payment id stored; one payment at the provider |
| 8 | Same as 7, the provider unreachable | Payment Failed `provider_unavailable` |
| 9 | Order canceled, and order expired, with a Pending payment; run the check | Payment Canceled at the provider and in the database |
| 10 | Same as 9 with `cancelFails` | Payment stays Pending with its provider payment id; Canceled on the next check once the provider recovers |
| 11 | Order canceled; the customer completed the payment meanwhile; the cancel answers 409 | The check reads the payment: Succeeded; order stays Canceled; automatic refund `order_canceled` |

## Cases

D8, E7, E8, E10, F4.
