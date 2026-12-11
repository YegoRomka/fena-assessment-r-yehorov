# TODO

Deferred work. Each item says what to do and why. Sections are in the order of work agreed on 2026-12-10.

## 1. Automated tests (brief 8.5)

In progress: cases in `docs/test-cases.md`, scenarios in `docs/tests`, one at a time with the user's approval.

## 2. Named constants instead of magic values

Agreed on 2026-12-11, to do after the tests. No behaviour changes, only names; frontend imports updated where it uses the same values.

- Refund reasons (`'customer_request'`, `'amount_mismatch'`, `'duplicate_payment'` in `refunds.service.ts` and `payment-events.service.ts`): a constant object in the style of `ErrorCode` instead of the `REFUND_REASONS` array.
- Message failure reasons (`'provider_unavailable'`, `'internal'`, `'recipient_rejected'` in `mock-mail.provider.ts` and `message-sending.job.ts`): the same.
- Payment failure reason `'provider_unavailable'` (twice in `payments.service.ts`): a named constant.
- Error detail reasons `'invalid_status'` and `'payment_in_progress'` (`payments.errors.ts`, `orders.errors.ts`): constants in `packages/shared`, since the frontend reads them.
- Numbers: `timeoutMs: 10_000` and `signatureToleranceSeconds: 300` in `config/mail.ts` and `config/payments.ts`; `/ 1000` (milliseconds per second) in `polling-job.ts` and `mock-payment.provider.ts`; `+ 50) / 100` in the rounding of `money.ts`; `* 60_000` (milliseconds per minute) in `orders/helpers/order-details.ts`; the backoff factor `2 **` in `message-sending.job.ts`.
- `test/integration/01-webhook-edge-cases.test.ts`: HTTP statuses from `HttpStatus`, error codes from `ErrorCode`, message keys from `order-message-keys.ts`; seed data, event types, fake provider statuses and test values from the constants in `test/support`.
- Test constants that repeat a value of `src` until it has a name there (`PROVIDER_UNAVAILABLE_FAILURE_REASON` in `02-payment-reconciliation.constants.ts`, `INVALID_STATUS_REASON` in `03-lazy-expiry.constants.ts`, `CUSTOMER_REQUEST_REASON` in `04-refund-retries.constants.ts`; `PROVIDER_UNAVAILABLE_REASON` and `RETRY_BACKOFF_FACTOR` in `05-message-delivery-retries.constants.ts`; `PAYMENT_IN_PROGRESS_REASON` and `DUPLICATE_PAYMENT_REASON` in `06-concurrency.constants.ts`): import the `src` constant instead.

## 3. Documentation (brief 8.2–8.7)

Setup instructions in the README, architecture diagram (implemented, simulated, needed for production), key decisions and known limitations, production readiness, AI log. Known limitations and production needs are collected from the `Risk` items in `docs/assumptions.md` and the consequences in `docs/decisions`.

## 4. Contract tests of provider adapters

Agreed on 2026-12-11, to do when the mock payment and mail providers are replaced by real integrations. The behaviour below depends on the provider's protocol, so it is not tested against the mocks; the tests were removed from the integration suite.

- Payment webhooks: signature check (missing, malformed, wrong secret, changed body, outside the tolerance), a body that is not JSON or has no data, an unsupported event type, an unknown provider in the URL (catalogue E2; former steps 1–4 of `docs/tests/01-webhook-edge-cases.md`).
- Payment create response lost on the network: the payment is failed and a later check finds it by its idempotency key (E7; former step 6 of `02-payment-reconciliation.md`); the same for a refund (former `lost_response` variant of step 5 of `04-refund-retries.md`).
- Mail provider answers: which statuses are temporary and which are permanent, and with which failure reason; a lost response is retried with the same idempotency key and the provider keeps one mail (I16; former steps 5–6 of `05-message-delivery-retries.md`).
- The integration tests drive the domain through in-process HTTP fakes that speak the mock protocol (`apps/backend/test/support/fake-*.ts`). Replace them with in-memory implementations of `PaymentProvider` and `MailProvider`, so the domain scenarios do not depend on any provider's protocol.

## Known gaps: implement if time allows, otherwise document as limitations

### Messages job transaction

The messages job keeps a batch of up to 100 messages locked in one transaction while it sends them one by one over HTTP; a slow mail provider keeps the transaction and a database connection open for minutes. Take messages with a lease, as payments do, and send them outside the transaction (risk in `docs/assumptions.md`, Notifications).

### Messages worker throughput

One worker sends at most 100 messages a minute. Add an alert on queue lag and a way to catch up; see the risk in `docs/assumptions.md` (Notifications).

### Catalogue search load

Search requests the API on every change of the query (300 ms debounce), from the first letter. Fine for a small catalogue. With many products, send the request from 3 characters; the name ILIKE search is already backed by a trigram index.

### Swagger error responses

Most endpoints do not document 404 (order, payment or product not found) and 400 (validation, unknown payment provider) responses.
