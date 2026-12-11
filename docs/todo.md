# TODO

Deferred work. Each item says what to do and why. Sections are in the order of work agreed on 2026-12-10.

## 1. Automated tests (brief 8.5)

Written tests and the critical paths still uncovered: `docs/tests.md`. Scenarios: `docs/tests`.

## 2. Documentation (brief 8.2–8.7)

Setup instructions in the README, architecture diagram (implemented, simulated, needed for production), key decisions and known limitations, production readiness, AI log. Known limitations and production needs are collected from the `Risk` items in `docs/assumptions.md` and the consequences in `docs/decisions`.

## 3. Contract tests of provider adapters

Agreed on 2026-12-11, to do when the mock payment and mail providers are replaced by real integrations. The behaviour below depends on the provider's protocol, so it is not tested against the mocks; the tests were removed from the integration suite.

- Payment webhooks: signature check (missing, malformed, wrong secret, changed body, outside the tolerance), a body that is not JSON or has no data, an unsupported event type, an unknown provider in the URL (former steps 1–4 of `docs/tests/01-webhook-edge-cases.md`).
- Payment create response lost on the network: the payment is failed and a later check finds it by its idempotency key (former step 6 of `02-payment-reconciliation.md`); the same for a refund (former `lost_response` variant of step 5 of `04-refund-retries.md`).
- Mail provider answers: which statuses are temporary and which are permanent, and with which failure reason; a lost response is retried with the same idempotency key and the provider keeps one mail (former steps 5–6 of `05-message-delivery-retries.md`).
- The integration tests drive the domain through in-process HTTP fakes that speak the mock protocol (`apps/backend/test/support/fakes`). Replace them with in-memory implementations of `PaymentProvider` and `MailProvider`, so the domain scenarios do not depend on any provider's protocol.

## Known gaps: implement if time allows, otherwise document as limitations

### Messages job transaction

The messages job keeps a batch of up to 100 messages locked in one transaction while it sends them one by one over HTTP; a slow mail provider keeps the transaction and a database connection open for minutes. Take messages with a lease, as payments do, and send them outside the transaction (risk in `docs/assumptions.md`, Notifications).

### Messages worker throughput

One worker sends at most 100 messages a minute. Add an alert on queue lag and a way to catch up; see the risk in `docs/assumptions.md` (Notifications).

### Catalogue search load

Search requests the API on every change of the query (300 ms debounce), from the first letter. Fine for a small catalogue. With many products, send the request from 3 characters; the name ILIKE search is already backed by a trigram index.

### Swagger error responses

Most endpoints do not document 404 (order, payment or product not found) and 400 (validation, unknown payment provider) responses.
