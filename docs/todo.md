# TODO

Deferred work. Each item says what to do and why. Sections are in the order of work agreed on 2026-12-10.

## 1. Automated tests (brief 8.5)

Only products and health are covered. Scope is chosen by the user from `docs/test-cases.md`.

## 2. Documentation (brief 8.2–8.7)

Setup instructions in the README, architecture diagram (implemented, simulated, needed for production), key decisions and known limitations, production readiness, AI log. Known limitations and production needs are collected from the `Risk` items in `docs/assumptions.md` and the consequences in `docs/decisions`.

## Known gaps: implement if time allows, otherwise document as limitations

### Messages job transaction

The messages job keeps a batch of up to 100 messages locked in one transaction while it sends them one by one over HTTP; a slow mail provider keeps the transaction and a database connection open for minutes. Take messages with a lease, as payments do, and send them outside the transaction (risk in `docs/assumptions.md`, Notifications).

### Messages worker throughput

One worker sends at most 100 messages a minute. Add an alert on queue lag and a way to catch up; see the risk in `docs/assumptions.md` (Notifications).

### Catalogue search load

Search requests the API on every change of the query (300 ms debounce), from the first letter. Fine for a small catalogue. With many products, send the request from 3 characters; the name ILIKE search is already backed by a trigram index.

### Swagger error responses

Most endpoints do not document 404 (order, payment or product not found) and 400 (validation, unknown payment provider) responses.
