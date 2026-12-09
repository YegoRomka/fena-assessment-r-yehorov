# Project instructions for Claude

## Context

Orders module for an e-commerce assessment (UK and Ireland market). Full brief: `Fena — Full-Stack Engineering Assessment.pdf` in `docs/`. Read it before starting any task that touches requirements.

## Stack

- Backend: Node.js 22, TypeScript (strict), NestJS, TypeORM, PostgreSQL 19
- Frontend: React (Vite), in `apps/frontend`
- Workspace: pnpm monorepo (`apps/*`, `packages/*`)
- Validation: class-validator on DTOs

## Layout

- `apps/backend` — HTTP API
- `apps/worker` — order expiry, messages sending, payment reconciliation; separate process
- `apps/frontend` — frontend
- `packages/shared` — order statuses and allowed transitions; the only source of truth for them
- `db/migrations` — schema;
- `seed` — initial data from the assessment;
- `docs/assumptions.md` — working assumptions;
- `docs/decisions` — accepted decisions (ADR). Decisions and assumptions state requirements; names, signatures, numbers and code in them are examples, not contracts, unless explicitly marked as decided.
- `docs/ai-log.md` — AI usage log;

## Commands

- `pnpm db:up` — start PostgreSQL
- `pnpm build` — build all packages
- `pnpm test` — run all tests
- Integration tests must run against real PostgreSQL, not an in-memory database

## Language

All code, comments, commit messages, documentation and test names are in English. Translate all other languages you found into English.

## Rules for domain code

- Money is stored and computed as integer minor units. Never use floats.
- Order status changes go through `ALLOWED_TRANSITIONS` from `packages/shared`. Do not hardcode transitions elsewhere.
- Stock and status changes use conditional `UPDATE ... WHERE` statements inside a transaction, not read-then-write.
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
