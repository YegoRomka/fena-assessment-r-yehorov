# Fena — Orders module

Work in progress. The full README (setup, decisions, assumptions, limitations, production readiness, architecture, AI usage) will be written later.

- AI usage log: `docs/ai-log.md`
- Assumptions: `docs/assumptions.md`

## Structure

- `apps/backend` — HTTP API (NestJS) and the worker (`src/worker.ts`): background jobs in a separate process, from the same code
- `apps/frontend` — frontend (React)
- `packages/shared` — order statuses and allowed transitions, API error codes
- `apps/backend/src/db/migrations` — TypeORM migrations (schema)
- `apps/backend/src/common` — TypeORM entities, enums, types and constants
- `apps/backend/src/modules` — Nest modules
- `db/migrations`, `db/analysis` — SQL drafts and data analysis that preceded the migrations
- `seed` — initial customers and products from the assessment

## Order Status

This is a simplification: an order can have many more statuses, and in production I would definitely ask the business which order statuses it plans to use. For the current assessment, and to keep it simple, an order can have only 5 statuses:

- New: when the customer places the order;
- Paid: when the customer has paid for the order;
- Canceled: if the customer cancels the order themselves before payment;
- Expired: if the order is not paid within the time set in the brief (10 minutes);
- Refunded: when the customer cancels the order and receives a refund.

New -> Paid -> Refunded
-> Canceled
-> Expired

## Running (draft)

Requires Node.js 24 (`.nvmrc`) and pnpm.

```
cp .env.example .env   # DATABASE_URL must match docker-compose.yml
pnpm install
pnpm db:up
pnpm db:migrate        # apply TypeORM migrations
pnpm db:seed           # load seed/001_reference_data.sql (once, on an empty database)
```

Run the API and the frontend in separate terminals:

```
pnpm dev:api   # API on http://localhost:3000/api (health check: /api/health), Swagger UI on http://localhost:3000/api/docs
pnpm dev:web   # frontend on http://localhost:5173, proxies /api to the API
pnpm dev:worker   # worker: sends queued messages (mock: HTML files in var/mail)
```

The worker reads two optional variables: `MAIL_OUTBOX_DIR` (default `var/mail` in the repository root) and `MOCK_MAIL_FAILURE` (`none`, `temporary`, `permanent` or `random`; default `none`) to demonstrate retries and failed messages. `dev:api` and `dev:worker` compile to the same `dist`; starting one of them rebuilds it for both.

The customer is identified by the `X-Customer-Email` header (no authentication). Errors have the shape `{ code, message, details? }`; the codes are in `packages/shared`.

Logs go to the console. `LOG_FORMAT=json` switches them to JSON lines. Another destination (a file, a log service) is a different `LoggerService` in `apps/backend/src/config/logger.ts`.

Other commands:

```
pnpm db:revert   # revert the last migration
pnpm test        # tests; backend integration tests recreate the database <name>_test from DATABASE_URL (or use TEST_DATABASE_URL)
```
