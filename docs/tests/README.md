# Test scenarios

One file per scenario that needs several steps, time control or provider failures. What is tested and why: `docs/tests.md`.

Every file has the same parts:

- **Goal**: what the scenario proves;
- **Level**: `int` (the Nest application with real PostgreSQL, providers faked, jobs called directly) or `e2e` (Playwright against the whole stack);
- **Data**: seed rows used;
- **Control**: how time and provider failures are produced;
- **Steps**: an action and the expected state after it: order, stock, coupon, payments, refunds, queued messages.

Common controls:

- **Time.** Move `orders.created_at`, `payments.next_attempt_at`, `refunds.next_attempt_at` or `messages.next_attempt_at` into the past with SQL, then run the job. Nothing waits for real time.
- **Jobs in `int`.** Call the batch method of the job directly (`OrderExpiryService.expireDueOrders`, `leaseDuePayments`, `leaseDueRefunds`, `dispatchPendingMessages`).
- **Providers in `int`.** In-process HTTP fakes of the mock providers (`apps/backend/test/support/fakes`), with a switch for each failure a scenario needs.
- **Providers in `e2e`.** The mock processes; failures switched with `POST /admin/config` of each mock.
- **Webhooks in `int`.** Sent by the test to `POST /api/payments/webhooks/:provider`, signed with the test secret (`t={unix},v1={hmac}` over `{t}.{body}`).
