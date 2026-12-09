# Fena — Orders module

Work in progress. The full README (setup, decisions, assumptions, limitations, production readiness, architecture, AI usage) will be written later.

- AI usage log: `docs/ai-log.md`
- Assumptions: `docs/assumptions.md`

## Structure

- `apps/backend` — HTTP API (NestJS)
- `apps/worker` — order expiry, messages sending, payment reconciliation; separate process
- `apps/frontend` — frontend (React)
- `packages/shared` — order statuses and allowed transitions
- `db/migrations` — schema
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

```
cp .env.example .env
pnpm db:up
```
