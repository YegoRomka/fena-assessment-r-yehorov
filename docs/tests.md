# Tests

`pnpm db:up`, then `pnpm test` from the repository root. Integration tests run against real PostgreSQL (a fresh database per file); the payment and mail providers are replaced by in-process fakes.

Every test was checked by breaking the code it covers and seeing it fail.

## Written

| Level | What | Tests | Why |
|---|---|---|---|
| int | [01 Webhook edge cases](tests/01-webhook-edge-cases.md) | 7 | An event is applied once, a final status never changes, a wrong amount or currency never pays an order and is refunded |
| int | [02 Payment reconciliation](tests/02-payment-reconciliation.md) | 10 | A lost webhook or an unavailable provider never leaves a payment Pending forever; a payment of a canceled order is canceled at the provider or refunded |
| int | [03 Lazy expiry](tests/03-lazy-expiry.md) | 10 | An order past its 10 minutes is expired by any request before the job runs: no payment, cancel or coupon change slips through |
| int | [04 Refund retries](tests/04-refund-retries.md) | 9 | A failed refund leaves the order Paid and can be repeated; an automatic refund is retried at most 3 times; a lost result is found |
| int | [05 Message delivery retries](tests/05-message-delivery-retries.md) | 5 | Retry delays and the attempt limit; a message is stored once |
| int | [06 Concurrency](tests/06-concurrency.md) | 14 | Last unit, one coupon, double click on Pay, success against cancel or expiry, worker replicas: no overselling, no double charge, no paid and canceled order |
| int | [07 Worker crash recovery](tests/07-worker-crash-recovery.md) | 4 | A crashed worker loses no payment, refund, message or expiry, and repeats none |
| unit | Money, VAT and coupon pricing, status transitions, amount check of a payment, available stock, payment options, expiry time, message keys, formatting | 91 | Money is computed per line with half-up rounding; transitions come from one table |
| unit | Frontend helpers: polling, countdown, payment notice, failed messages, basket limits | 42 | Cheap to test; not critical |

The integration tests cover the asynchronous and concurrent paths first: they cost money when wrong (double charge, a paid order not recorded, stock oversold), and they cannot be checked by clicking through the interface.

## Still needed for the critical paths

Integration tests at the API level:

- **Ownership.** Every endpoint rejects another customer's order and payment. There is no authentication, so this check is the only protection.
- **Order creation.** Not enough stock; a coupon of another customer or already used; currency and country taken from the customer, never from the body; no price in the customer's currency; stock reserved and coupon marked used.
- **Payment and refund.** `free` refused for a non-zero total; payment of an order that is not New; refund of an order that is not Paid; the amount sent to the provider equals the order total.
- **Coupon and cancel.** Coupon change refused while a payment is in progress (the provider would charge the old total); change or cancel of an order that is not New; cancel returns stock and coupon.
- **Expiry.** A paid order never expires; negative stock is returned correctly.

End-to-end tests (Playwright, whole stack): scenarios [08–13](tests/) are written as steps, not automated.

## With real integrations

The mock providers stand in for real payment and mail providers and will be replaced. Tests of the mock protocol were therefore not kept: they would test code that is going away. When a real provider is connected:

- **Contract tests of its adapter** against the provider's sandbox or recorded responses: webhook signature and parsing, mapping of provider errors to "unavailable" and "rejected", a lost response repeated with the same idempotency key, which mail errors are temporary and which are permanent.
- **Provider doubles at the contract level.** The integration tests talk to HTTP fakes of the mock protocol; replace them with in-memory implementations of `PaymentProvider` and `MailProvider`, so the scenarios above stay valid for any provider.
- **A smoke test against the sandbox**: pay, refund, receive the email.

Details: [todo, section 3](todo.md#3-contract-tests-of-provider-adapters).
