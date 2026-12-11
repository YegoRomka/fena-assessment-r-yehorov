# Payment reconciliation

**Goal.** When a webhook is lost or the provider is down, the payment check of the worker finds the real result and applies it; a payment never stays Pending forever.

**Level.** int.

**Data.** C001; P001 ×1. A fresh order for every row.

**Control.** Fake payment provider modes: `createFailure = error`, `cancelFails`, and a status change at the provider without a webhook. The test runs one pass of the job with `PaymentReconciliationJob.reconcileDuePayments()`, after moving `next_attempt_at` into the past (the first check is 60 seconds after creation). The state left by an API process that stopped between inserting a payment and the provider response is a Pending row without a provider payment id, inserted by the test.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | No webhook; the payment succeeds at the provider; run the check | Payment Succeeded; order Paid; message `order:{id}:paid` |
| 2 | Same with "failed" and "canceled" at the provider | Payment Failed or Canceled; order New; a new payment can be started |
| 3 | Checkout still open at the provider; run the check | Payment Pending; leased for 60 seconds; a second run at once does not take it |
| 4 | Payment younger than its first check; run the check | Not taken |
| 5 | Provider answers "create payment" with 503 | `PAYMENT_PROVIDER_UNAVAILABLE`; payment Failed `provider_unavailable`; a payment with another provider can be started at once |
| 6 | API stopped after inserting the payment; the provider holds a payment under the same key; run the check | The check repeats "create payment" with the same key; provider payment id stored; one payment at the provider |
| 7 | Same as 6, the provider unreachable | Payment Failed `provider_unavailable` |
| 8 | Order canceled, and order expired, with a Pending payment; run the check | Payment Canceled at the provider and in the database |
| 9 | Same as 8 with `cancelFails` | Payment stays Pending with its provider payment id; Canceled on the next check once the provider recovers |
| 10 | Order canceled; the customer completed the payment meanwhile; the cancel answers 409 | The check reads the payment: Succeeded; order stays Canceled; automatic refund `order_canceled` |

A create response lost on the network depends on how the provider adapter treats a broken connection; it is covered by contract tests of a real provider adapter ([todo](../todo.md#4-contract-tests-of-provider-adapters)).

## Cases

D8, E8, E10, F4.
