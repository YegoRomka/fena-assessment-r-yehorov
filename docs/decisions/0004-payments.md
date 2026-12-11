# ADR 0004: Payments through an external provider, simulated by a mock

## Status

Accepted.

## Context

- Real payment processing is not required; payments must be simulated (section 7.2).
- The simulation should follow the model of real providers (for example Stripe, Adyen, Checkout.com), so that a real provider can replace the mock without changing the order flow.
- Card data must never pass through our backend (PCI DSS).
- An order expires 10 minutes after creation if unpaid. A payment can complete after that.
- Any component (API, worker, provider) can fail at any moment; a payment result must not be lost.
- The author has no hands-on experience with payment provider integrations. This design follows the public model of well-known providers and was worked out with AI assistance.

## Decision

### Flow

1. The customer starts a payment. The backend records the payment as in progress and commits before calling the provider, so a crash during the call leaves a trace.
2. The backend creates the payment at the provider:
   - with an idempotency key, so a retried call does not create a second payment;
   - with our payment id as the merchant reference (for example `metadata` at Stripe, `merchantReference` at Adyen), so every provider event can be matched to our payment.
3. The frontend receives what it needs to complete the payment on the provider side (for example a client secret or a checkout URL). The customer completes the payment there. The result reported by the frontend is not trusted.
4. The provider is the source of truth for the result. It reaches us by webhook (primary path) or by reconciliation polling (fallback).
5. A repeated "pay" request is not just rejected: it continues the payment in progress. If the payment never reached the provider or its answer was lost (no provider payment id), the provider call is repeated with the same idempotency key and returns the same provider payment. Otherwise the payment is read from the provider to get the data the client needs again; that data is a secret and is not stored.

### Provider availability

- The providers offered to the customer come from configuration: order details list every configured provider the order can be paid with. The API does not check a provider before offering it, as shops on real providers do not: availability is found out by the real call.
- If the provider does not answer when a payment is started, the request fails with `PAYMENT_PROVIDER_UNAVAILABLE`. A payment that never reached the provider (no provider payment id) is marked failed (`provider_unavailable`) at once, so the customer can retry or choose another provider without canceling anything. This is safe: even if the provider created it and the answer was lost, nobody received the data to complete it, so it can never be paid.
- A payment that never reached the provider and cannot be canceled there because the provider is unreachable is canceled on our side only, for the same reason. The worker marks such payments failed if the customer leaves them.

### Webhook handling (synchronous)

- The handler verifies the signature and processes the event in one transaction: record the event (a duplicate event ends the handling with success), update the payment only if it is still in progress, apply the result to the order, commit, answer 2xx.
- If anything fails, the transaction rolls back and the handler answers with an error. The provider retries the webhook: its retries act as our queue, so no separate inbox worker is needed.
- An event with an unknown merchant reference (for example a payment created manually in the provider's dashboard) is acknowledged, logged and alerted, and not stored.

### Amount check

- Every result of a payment, whatever path brings it (webhook, reconciliation, API), is applied in one place, which compares the amount and currency reported by the provider with the ones we sent.
- A success with a different amount does not pay the order. The payment is recorded as succeeded with the charged amount and refunded automatically; the mismatch is logged as an error for an alert. A failure or cancellation with a different amount is applied as usual, with a warning.
- Real e-commerce systems usually hold such an order for manual review (refund, collect the difference or accept). An automatic refund is the simplification chosen here: it reuses the automatic refund flow and the order is never fulfilled for a wrong amount.

### Single point of contact with orders

The payments module changes orders only through one idempotent operation of the orders module (for example `markPaid`). It moves the order to paid only if it is still new, sends the confirmation message, and for an expired order starts the automatic refund. A repeated call does nothing.

### Reconciliation

The worker polls the provider for payments that stay in progress longer than a threshold, in case webhooks never arrive. A payment without a provider payment id is recovered the same way as a repeated "pay": the provider call is repeated with the same idempotency key. If the provider is still unavailable, the payment is marked failed and the customer can start a new one.

Refunds are reconciled the same way: refunds that stay in progress longer than a threshold are read from the provider; a refund without a provider id is recovered by repeating the call with the same idempotency key.

The provider keeps idempotency keys for a limited time (for example 24 hours at Stripe). This is far longer than the life of an unpaid order (10 minutes), so recovery never needs an expired key. A provider payment left without our id can never be paid, because nobody received the data to complete it.

### Several payments per order

- An order can have several payments, for example a failed or canceled one at provider A and a successful one at provider B. Retries inside one provider are internal to the provider; we see only the final outcome.
- At most one payment in progress per order. A new payment can be started only after the previous one is closed or canceled at the provider.
- An order is paid by at most one payment. The provider decides whether a payment succeeds, so a second success cannot be prevented by our database (for example a payment canceled by us that still succeeds at the provider). Such a payment is recorded as succeeded and refunded automatically.
- Providers share one interface; each provider is a separate implementation. Real providers differ (what the client does next, status models, webhook formats), so the interface covers the common core: create, cancel, refund, get status, verify and parse an event.

### Expiry and payment race

- When an order expires, its open payment is canceled at the provider.
- If a payment still succeeds for an expired order, it is refunded automatically and the customer is notified.
- The rule "10 minutes have passed" lives in one place in the orders module and is applied by everything that touches a new order: the expiry job, every API request that reads or changes it, and the application of a provider result. Whoever meets an order past its window first expires it, with the same effects as the job (stock returned, open payment scheduled for cancellation, message queued). The job remains for orders nobody touches.
- A success that arrives after the 10 minutes is applied to an expired order and refunded automatically, even if the job has not run yet. The outcome no longer depends on when the job ran. Risk, accepted: a customer who completes the checkout just before the deadline can get a refund when the webhook arrives late; the payment check of the worker can shift the result by its delay too.

### Refunds

- A refund is a separate object at the provider with its own id and status.
- Like a payment, it is created with an idempotency key and our refund id as the merchant reference. Its result arrives by webhook and is handled the same way as payment events.
- At most one refund in progress or succeeded per payment; after a failed refund a new one can be created.
- A customer refund moves the order to refunded when the provider confirms it; until then the order stays paid.
- An automatic refund after expiry leaves the order expired; only the payment is refunded.
- A failed automatic refund is retried by the worker as a new refund, up to 3 attempts in total. After that it is logged as an error and needs manual handling.

### Mock provider

A separate process with the shape of a real provider. It must support:

- creating a payment with an idempotency key and a merchant reference, returned in every webhook;
- completing a payment successfully or unsuccessfully (section 7.2);
- signed webhooks, retried on non-2xx responses;
- reading a payment's status, for reconciliation;
- creating a refund and confirming it by webhook;
- acting as more than one provider, to show switching providers after a failure;
- failure modes for demonstration (for example a dropped webhook or an error response).

## Alternatives considered

- Active health check of each provider before offering it (implemented first, then removed): a cheap request cached for a few seconds, and only the providers that answered are shown. It generates constant traffic while order pages are open, a passed check does not guarantee the next call, and real shops do not do it.
- Circuit breaker: a provider is hidden or moved down after several failed real calls in a row and tried again after a pause. Needs no extra traffic; a candidate for production with several providers.
- Synchronous payment endpoint that returns success or failure directly. Simpler, but does not match real providers and hides webhook, retry and race handling.
- Mock provider as a module inside the monolith. Simpler to run, but without real HTTP calls and webhooks it does not demonstrate failure handling.
- A message broker (RabbitMQ, Kafka) for payment results. Not needed: provider retries give at-least-once delivery of payment results. Brokers are at-least-once as well, so deduplication in our database, in the same transaction as the state change, is needed anyway.
- Asynchronous inbox (store the event, answer 2xx, process later by a worker). More moving parts for no gain at this load; provider retries already give durability. Webhook processing is a few updates and fits well within provider timeouts.

## Consequences

- One more process to run locally.
- Extra data: payments, refunds and a log of provider events (one log for payment and refund events). Besides deduplication, the log serves disputes and incident analysis in place of a separate logging system. Limitation: raw payloads may contain personal data; retention and cleanup are not implemented.
- If payment processing keeps failing because of a bug, the provider eventually stops retrying. Reconciliation covers this case.
- If payments are extracted into a service, the one transaction splits in two: the payments service publishes a "payment succeeded" event through its own outbox, and an orders consumer calls the same idempotent operation. Its logic does not change. Payment and order status are then no longer atomic: an order can expire in between, which is covered by the automatic refund.
