# Fena — Orders module

Work in progress. The full README (setup, decisions, assumptions, limitations, production readiness, architecture, AI usage) will be written later.

- AI usage log: `docs/ai-log.md`
- Assumptions: `docs/assumptions.md`

## Structure

- `apps/backend` — HTTP API (NestJS) and the worker (`src/worker.ts`): background jobs in a separate process, from the same code
- `apps/frontend` — frontend (React)
- `apps/payment-provider` — mock of an external payment provider, a separate process that does not share code or data with the application
- `apps/mail-provider` — mock of an external email provider, a separate process like the payment mock
- `packages/shared` — order statuses and allowed transitions, API error codes
- `apps/backend/src/db/migrations` — TypeORM migrations (schema)
- `apps/backend/src/common` — TypeORM entities, enums, types and constants
- `apps/backend/src/modules` — Nest modules
- `seed` — initial customers and products from the assessment

## Running (draft)

Requires Node.js 24 (`.nvmrc`), pnpm and Docker.

```
pnpm install
cp .env.example .env   # see Environment variables below; DATABASE_URL must match docker-compose.yml
pnpm start
```

`pnpm start` sets up the database (`pnpm db:setup`), builds the backend and the mock providers, and runs every process in one terminal, each line prefixed with its name: the API, the worker, the mock payment providers `mock_a` and `mock_b`, the mock mail provider and the frontend. Ctrl+C stops all of them; when one of them stops, the others stop too.

`pnpm db:setup` starts PostgreSQL in Docker, applies the migrations and loads the seed data, then prints `Database is ready`, or the step that failed. It is safe to run again: applied migrations are skipped, and the seed is skipped when the database already has customers.

For development, run the processes separately, with rebuild on change:

| Command | What it runs |
| --- | --- |
| `pnpm dev:backend` | API on http://localhost:3000/api (health checks: `/api/health/live`, `/api/health/ready`), Swagger UI on http://localhost:3000/api/docs |
| `pnpm dev:frontend` | Frontend on http://localhost:5173, proxies `/api` to the API |
| `pnpm dev:worker` | Worker: sends queued messages to the mail provider, expires unpaid orders, cancels open payments of canceled and expired orders, sends refunds and reconciles payments and refunds with the provider |
| `pnpm dev:payment-provider` | Mock payment provider `mock_a` on http://localhost:4000 (admin page: `/admin`) |
| `pnpm dev:payment-provider mock_b` | Optional second provider on http://localhost:4001 |
| `pnpm dev:mail-provider` | Mock mail provider on http://localhost:4100 (admin page: `/admin`) |

`WORKER_JOBS` selects the jobs a worker process runs, so each job can be scaled with its own number of replicas; replicas of the same job are safe to run together. `dev:backend` and `dev:worker` compile to the same `dist`; starting one of them rebuilds it for both.

The mock payment provider keeps everything in memory; a restart clears it. It has a Stripe-like API (`/v1/payments`, `/v1/refunds`, `Authorization: Bearer`, `Idempotency-Key`), a checkout page where the customer pays, declines or cancels, and signed webhooks (`X-Mock-Signature: t=<unix time>,v1=<HMAC-SHA256 of "<t>.<body>">`), retried after 10 s, 30 s, 1 min, 5 min and 15 min until the answer is 2xx. The admin page shows payments, refunds and webhook deliveries, resends an event and switches failure modes: dropped webhooks, errors or a lost response on payment creation, failing cancel, failing refunds, charging a different amount. Two providers are configured, `mock_a` (default) and `mock_b`; each is a separate instance of the mock.

The mock mail provider keeps the request log in memory and writes every accepted message as an HTML file to `var/mail`. Its API is `POST /v1/messages` with `Authorization: Bearer` and `Idempotency-Key` (the id of our message): a repeated request with the same key does not create a second message. The admin page lists the accepted messages and every send request with its result, and switches the failure mode: `temporary` (503, the worker retries), `permanent` (422 invalid recipient, the message fails at once), `lost_response` (the message is accepted and the connection is closed, the worker retries and the key prevents a duplicate). A recipient without `@` is always rejected as invalid.

Frontend conventions and commands, including regeneration of API types after an API change, are in `apps/frontend/README.md`.

The customer is identified by the `X-Customer-Email` header (no authentication). `GET /api/customers/me` returns the customer for the header and serves as the login check. `API_DEV_ENDPOINTS_ENABLED=true` adds `GET /api/dev/customers`, the list of all customers for the login screen; it is for development and review only and must stay off in production. Errors have the shape `{ code, message, details? }`; the codes are in `packages/shared`.

Logs go to the console as text; `JSON_LOGS` in `apps/backend/src/config/logger.ts` switches them to JSON lines. Another destination (a file, a log service) is a different `LoggerService` in `apps/backend/src/config/logger.ts`.

Other commands:

```
pnpm db:up       # start PostgreSQL only
pnpm db:migrate  # apply migrations
pnpm db:seed     # load seed data (skipped when the database already has customers)
pnpm db:revert   # revert the last migration
pnpm test        # tests; backend integration tests recreate the database <name>_test from DATABASE_URL (or use TEST_DATABASE_URL)
```

### Environment variables

All processes read the `.env` file in the repository root; `.env.example` lists every variable with development values. A process stops at startup when a required variable is missing. A deployed process gets only the variables of its groups.

| Group                                                      | Variable                                                         | Required                                   | Meaning                                                                                                                               |
| ---------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Shared: API, worker, migrations, seed, tests               | `DATABASE_URL`                                                   | yes                                        | PostgreSQL connection string                                                                                                          |
| Shared: API, worker, mock payment providers                | `PAYMENT_MOCK_A_URL`, `PAYMENT_MOCK_B_URL`                       | yes                                        | Provider base URL; the mock listens on its port                                                                                       |
|                                                            | `PAYMENT_MOCK_A_API_KEY`, `PAYMENT_MOCK_B_API_KEY`               | yes                                        | API key of the provider                                                                                                               |
|                                                            | `PAYMENT_MOCK_A_WEBHOOK_SECRET`, `PAYMENT_MOCK_B_WEBHOOK_SECRET` | yes                                        | Webhook signing secret                                                                                                                |
| API                                                        | `PORT`                                                           | yes                                        | Port the API listens on                                                                                                               |
|                                                            | `FRONTEND_URL`                                                   | yes                                        | Public URL of the frontend; the customer returns there after checkout                                                                 |
|                                                            | `API_DEV_ENDPOINTS_ENABLED`                                      | no, default `false`                        | `true` adds the dev endpoints; never in production                                                                                    |
| Worker                                                     | `WORKER_JOBS`                                                    | no, default all                            | Comma-separated jobs: `messages`, `order-expiry`, `payment-reconciliation`, `refund-reconciliation`                                   |
| Shared: worker, mock mail provider                         | `MAIL_MOCK_URL`                                                  | yes                                        | Mail provider base URL; the mock listens on its port                                                                                  |
|                                                            | `MAIL_MOCK_API_KEY`                                              | yes                                        | API key of the mail provider                                                                                                          |
| Mock mail provider                                         | `MAIL_MOCK_OUTBOX_DIR`                                           | yes                                        | Folder for accepted messages; a relative path starts at the repository root                                                           |
| Development tools: mock payment providers, Vite, API types | `API_URL`                                                        | yes                                        | Public URL of the API without `/api`: webhook target of the mock, `/api` proxy of the Vite dev server, source of the OpenAPI document |
| Tests                                                      | `TEST_DATABASE_URL`                                              | no, default `<DATABASE_URL database>_test` | Database the integration tests recreate                                                                                               |
