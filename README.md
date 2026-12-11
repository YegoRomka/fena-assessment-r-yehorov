# Fena: Orders module

The Orders module for an e-commerce platform serving the UK (GBP) and Ireland (EUR). It covers order creation with stock reservation and coupons, simulated payments, automatic expiry of unpaid orders, confirmation emails and full refunds.

## Structure

- `apps/backend`: HTTP API (`src/main.ts`) and worker (`src/worker.ts`), built from one codebase
- `apps/frontend`: React frontend
- `apps/payment-provider`: mock payment provider, two instances (`mock_a`, `mock_b`)
- `apps/mail-provider`: mock mail provider
- `packages/shared`: order statuses, allowed transitions, API error codes
- `seed`: initial customers and products from the assessment

## Quick start

Requires Node.js 24 (`.nvmrc`), pnpm and Docker.

```bash
cp .env.example .env
pnpm install
pnpm start
```

`pnpm start` sets up the database, builds the backend and the mocks, and runs every process in one terminal: the API, the worker, both payment mocks, the mail mock and the frontend. Ctrl+C stops all of them.

Or run the whole stack in containers:

```bash
docker compose up --build --detach --wait
docker compose down
```

| Mode           | Frontend              | API                       |
| -------------- | --------------------- | ------------------------- |
| `pnpm start`   | http://localhost:5173 | http://localhost:3000/api |
| Docker Compose | http://localhost:8080 | http://localhost:3000/api |

Swagger UI is at `/api/docs`. Ports and URLs come from `.env`.

The customer is identified by the `X-Customer-Email` header. There is no authentication.

## Development

Run each process separately, with rebuild on change:

| Command                     | What it runs                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------ |
| `pnpm db:up`                | PostgreSQL only                                                                                  |
| `pnpm dev:backend`          | API on http://localhost:3000                                                                     |
| `pnpm dev:frontend`         | Frontend on http://localhost:5173, proxies `/api` to the API                                     |
| `pnpm dev:worker`           | Worker, all jobs                                                                                 |
| `pnpm dev:payment-provider` | Mock `mock_a` on http://localhost:4000 (`mock_b`: `pnpm dev:payment-provider mock_b`, port 4001) |
| `pnpm dev:mail-provider`    | Mock mail provider on http://localhost:4100                                                      |

`dev:backend` and `dev:worker` compile to the same `dist`; starting either rebuilds it for both. The API cannot run both natively and in Compose at once, because both use port 3000.

## Database

- `pnpm db:setup`: start PostgreSQL, apply migrations, load seed data. Safe to run again.
- `pnpm db:migrate`, `pnpm db:revert`, `pnpm db:seed`, `pnpm db:down`.

## Docker

- `pnpm docker:build` builds three images: `orders-api`, `orders-worker`, `orders-frontend`.
- The API and the worker come from one Dockerfile (`apps/backend/Dockerfile`) and contain production dependencies only. They take their configuration from the environment, not from `.env`.
- The frontend is served by nginx, which proxies `/api` to `API_URL`.
- `docker-compose.yml` runs PostgreSQL, `migrate` (migrations and seed, then exits), the API (healthy on `/api/health/ready`), the worker and the frontend. Backend services read `.env` when it exists; Compose overrides `DATABASE_URL`, the mock URLs (`host.docker.internal`) and `FRONTEND_URL`.
- Inside a container, `localhost` is the container itself. Use addresses reachable from it.

## Configuration

`.env.example` lists every variable with development values. A process stops at startup if a required variable is missing. A deployed process receives only the variables of its own group.

- `WORKER_JOBS` selects the worker jobs: `messages`, `order-expiry`, `payment-reconciliation`, `refund-reconciliation`. Each job can be scaled with its own replicas; replicas are safe to run together.
- `API_DEV_ENDPOINTS_ENABLED=true` adds `GET /api/dev/customers` for review. Keep it off in production.
- Logs are text by default. `JSON_LOGS` in `apps/backend/src/config/logger.ts` switches them to JSON lines.

## Mock providers

- **Payment mock.** A Stripe-like API with a checkout page and signed webhooks, retried for up to 15 minutes. The admin page at `/admin` resends events and switches failure modes: dropped webhooks, errors or lost responses on creation, failing cancel or refunds, a different charged amount. State is in memory.
- **Mail mock.** `POST /v1/messages` is idempotent by `Idempotency-Key`. Accepted messages are written as HTML to `MAIL_MOCK_OUTBOX_DIR`. The admin page at `/admin` switches failure modes: `temporary` (503), `permanent` (422) and `lost_response`.

## API conventions

- `GET /api/customers/me` returns the customer for the header and serves as the login check.
- Errors have the shape `{ code, message, details? }`. Codes are in `packages/shared`.

## Tests

```bash
pnpm db:up
pnpm test
```

Integration tests run against real PostgreSQL. Scenarios and what each proves: [docs/tests.md](docs/tests.md).

## Key decisions

- **pnpm monorepo.** `packages/shared` is the single source of truth for statuses, transitions and error codes.
- **Modular monolith on one database** ([ADR 0003](docs/decisions/0003-modular-monolith-shared-db.md)). Order and its side effects share a transaction, so no saga is needed.
- **PostgreSQL** ([ADR 0001](docs/decisions/0001-database.md)) and **TypeORM** ([ADR 0002](docs/decisions/0002-orm.md)).
- **External payment provider**, simulated ([ADR 0004](docs/decisions/0004-payments.md)). The provider is the source of truth for payment results.
- **Independent messages module** with retries in its own worker ([ADR 0006](docs/decisions/0006-notifications.md)).
- **Idempotency.** Payment creation is idempotent. Order creation is not; a duplicate order is an accepted risk ([ADR 0007](docs/decisions/0007-api-idempotency.md)).

Business assumptions: [docs/assumptions.md](docs/assumptions.md). Order lifecycle: [docs/order-flow.md](docs/order-flow.md).

## Architecture

- **API and worker** are separate processes from one codebase, scaled independently.
- Order creation, stock reservation, coupon redemption and the message queue share one database transaction.
- Payment and mail providers are external services, simulated locally by mocks.

Production target: Amazon ECS on Fargate with RDS PostgreSQL (Multi-AZ).

```mermaid
flowchart LR
  C["Client"] --> CF["CloudFront"]
  CF -->|"/"| S3["S3: React SPA"]
  CF -->|"/api/*"| ALB["ALB"]
  P["Payment provider"] -->|"webhook"| ALB
  ALB --> API["ECS: API, 2+ tasks"]
  W["ECS: Workers"] --> DB[("RDS PostgreSQL, Multi-AZ")]
  API --> DB
  W --> EXT["External providers: payment, email"]
```

## Known limitations

- No authentication; customers are identified by the email header.
- Payment and mail providers are mocks; no real payments or emails are sent.
- No partial refunds.
- Not production-ready yet: real providers, authentication, monitoring, backups and a personal-data policy are still missing.

## AI-assisted development

The project was built with Claude Code. I worked as the lead and reviewer: the agent proposed and implemented, I set the tasks, reviewed every plan and every diff, and made the decisions.

```mermaid
flowchart TD
  T["Task: one feature, page or fix"] --> P["Agent restates the task and done criteria, proposes a plan, asks open questions"]
  P --> R1{"I review the plan"}
  R1 -->|"corrections, decisions"| P
  R1 -->|"approve"| I["Agent implements, runs build, lint and tests"]
  I --> R2{"I review the code"}
  R2 -->|"remarks"| F["Agent fixes"]
  F --> R2
  R2 -->|"commit"| C["One commit per task"]
  R2 -.->|"a remark that applies everywhere"| K["Project rules: CLAUDE.md, ADRs, assumptions, frontend README"]
  R1 -.->|"a decision"| K
  K -.->|"read before every task"| P
```

- **Plan before code.** No change starts without an agreed plan. A large task (the payments module) is split into small buckets, each easy to review, and run in batches.
- **Decisions are mine and written down.** Architecture choices are recorded as ADRs, business answers the brief does not give as assumptions. They state requirements, not contracts, so that the agent does not treat an example as a fixed API.
- **Review turns into rules.** A remark that applies beyond one file (raw SQL instead of TypeORM, methods without `this`, magic values, styles in markup) becomes a standing rule (`CLAUDE.md`, the frontend README or the agent's memory), enforced by lint where possible, so that it is not repeated.
- **Everything generated is verified.** Including the starting documents and data structures: the schema was checked against requirements, each test was checked by breaking the code it covers.
- **The agent stays in scope.** It commits only on my command, never pushes, names every new dependency with a reason, and cannot read `.env`; when it goes beyond the approved task, the work is stopped and rolled back.

One example per stage, with prompts and outcomes: [docs/ai-log.md](docs/ai-log.md).
