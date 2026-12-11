# Project instructions for Claude

## Context

Orders module for an e-commerce assessment (UK and Ireland market). Full brief: `Fena — Full-Stack Engineering Assessment.pdf` in `docs/`. Read it before starting any task that touches requirements.

## Stack

- Backend: Node.js 24, TypeScript (strict), NestJS, TypeORM, PostgreSQL 19
- Frontend: React (Vite), HeroUI v3, Tailwind CSS v4, React Router, TanStack Query, Zustand, i18next, openapi-fetch; in `apps/frontend`
- Workspace: pnpm monorepo (`apps/*`, `packages/*`)
- Validation: class-validator on DTOs

## Layout

- `apps/backend` — HTTP API (`src/main.ts`) and worker (`src/worker.ts`, separate process: order expiry, messages sending, payment reconciliation). Each job lives in the module it belongs to, in `{module-name}/jobs/{name}.job.ts` (or in the `jobs` folder of its feature folder), and extends `PollingJob` (`src/common/jobs/polling-job.ts`); `src/modules/worker.module.ts` wires the jobs
- `apps/payment-provider` — mock of an external payment provider (plain `node:http`, in-memory, no shared code with the app)
- `apps/frontend` — frontend
- `packages/shared` — order statuses and allowed transitions, API error codes; the only source of truth for them
- API errors: throw `DomainError` with a code from `ErrorCode` in `packages/shared`; the global filter maps codes to HTTP statuses (`apps/backend/src/common/errors/error-status.ts`)
- Every API error is a subclass of `DomainError` with a business name (`OrderNotEditableError`), in `{module}.errors.ts` in the root of the module or of its feature folder (`orders.errors.ts`, `refunds.errors.ts`); used by several modules → `src/common/errors/{name}.errors.ts`. The constructor only builds the error from its arguments: no queries, no conditions on state. The code that throws finds the reason (for example, after a failed conditional `UPDATE`). Code outside `src/common` never calls `new DomainError` directly; in `src/common` only generic decorators do, which take the code as a parameter
- `apps/backend/src/db/migrations` — schema (TypeORM migrations, raw SQL);
- `apps/backend/src/common/entities` — TypeORM entities;
- `apps/backend/src/common/enums`, `apps/backend/src/common/types`, `apps/backend/src/common/constants` — enums, types and constants;
- `apps/backend/src/modules/{module-name}/{content}.{ext}` — Nest modules; `app.module.ts` is in `src/modules`;
- A large module may split into feature folders inside it, one Nest module still (`payments/refunds`, `payments/events`). A feature folder follows the module rules: its own `helpers/`, `jobs/`, `{feature}.types.ts` and `{feature}.constants.ts`. It imports the module root and other feature folders through the alias (`#modules/payments/payments.service.js`);
- Services, jobs, providers and helpers declare no interfaces, types or constant values. They go next to the file, in `{name}.types.ts` and `{name}.constants.ts`, where `{name}` is the file name without its role (`stock.service.ts` → `stock.types.ts`, `order-expiry.job.ts` → `order-expiry.constants.ts`). Those of `helpers` go to `{module-name}.types.ts` and `{module-name}.constants.ts` in the root of the module or of its feature folder. Used by several modules → `src/common/types` or `src/common/constants`. Exceptions: provider contracts (`providers/*-provider.ts`), DTOs, entities, and runtime objects such as a `Logger` or `Intl` formatter;
- `seed` — initial data from the assessment;
- `docs/assumptions.md` — working assumptions;
- `docs/decisions` — accepted decisions (ADR). Decisions and assumptions state requirements; names, signatures, numbers and code in them are examples, not contracts, unless explicitly marked as decided.
- `docs/ai-log.md` — AI usage log;

## Backend imports

- Between top-level folders of `apps/backend/src`, import through the aliases from `package.json#imports`: `#common/*`, `#config/*`, `#db/*`, `#modules/*`. Never use `../`.
- Inside the same folder and its subfolders, use `./`.
- An alias resolves to `src` for TypeScript (`types` condition) and to `dist/src` for Node (`default` condition).

## Frontend

- Rules for the frontend (structure, imports, components and hooks, HeroUI styles, theme, texts, API types) are in `apps/frontend/README.md`. Read it before any frontend task and keep it up to date when a rule changes.

## Class methods

- A method that does not use `this` is either `static` or a function in the `helpers` folder of its module (`src/modules/{module-name}/helpers`). Enforced by `@typescript-eslint/class-methods-use-this`; controllers and members required by an interface (for example migrations) are exempt.
- `static` when only its own class uses it; `helpers` when several classes of the module use it.

## Migrations

- One migration per operation. Creating tables and filling lookup tables are separate migrations.
- File name: `{timestamp}{xx}-{operation}-{name}.ts`. `timestamp` is `date +%s`. `xx` is the sequence number of migrations created together, starting at `00`. `operation` is `create`, `update`, `insert`, `delete` and so on. Example: `179683262103-insert-order-status-table.ts`.
- Class name: `{Operation}{Name}{timestamp}0{xx}`, for example `InsertOrderStatusTable1796832621003`. TypeORM reads the last 13 digits of the class name as the timestamp.
- Register every migration in `src/db/migrations/index.ts`.

## Commands

- `pnpm db:up` — start PostgreSQL
- `pnpm db:migrate`, `pnpm db:revert` — apply or revert migrations
- `pnpm db:seed` — load seed data
- `pnpm build` — build all packages
- `pnpm test` — run all tests
- Integration tests must run against real PostgreSQL, not an in-memory database

## Language

All code, comments, commit messages, documentation and test names are in English. Translate all other languages you found into English.

## Rules for domain code

- Money is stored and computed as integer minor units. Never use floats.
- Order status changes go through `ALLOWED_TRANSITIONS` from `packages/shared`. Do not hardcode transitions elsewhere.
- Stock and status changes use conditional `UPDATE ... WHERE` statements inside a transaction, not read-then-write.
- Lock order: the order row first (`lockOrder` in `orders/helpers/order-locks.ts`), then its payments and refunds. A payment or refund row is never locked or referenced by a new row (a foreign key takes a lock) before its order is locked; otherwise concurrent webhooks and API calls deadlock.
- Currency and VAT country come from the customer record, never from the request body.
- Multiple worker replicas must be safe: use `FOR UPDATE SKIP LOCKED` for batch selection.
- Emails go through the independent messages module (ADR 0006), requested in the same transaction as the state change.
- Expiry time is based on database `now()`.

## Working rules

- Work one task at a time. Before starting, restate the task and its done criteria in one short paragraph.
- When a decision depends on an unanswered customer question, do not guess silently. Add the assumption to `docs/assumptions.md` and say so in the report.
- After each task: run the relevant tests, update `docs/assumptions.md` if needed, and add an entry to `docs/ai-log.md`.
- Report at the end of a task: what changed (file list), what was tested and the result, what is still open.
- Do not add dependencies without saying which and why.
- Do not run `git commit` or `git push` unless explicitly asked.
- Do not read or print `.env` files or any secrets.
- Keep the scope of each task. Do not refactor unrelated code.

## Out of scope

Authentication, partial refunds, currency conversion, real email or payment providers. Do not implement them; document them as limitations.
