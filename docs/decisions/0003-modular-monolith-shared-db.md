# ADR 0003: Modular monolith on a shared database

## Status
Accepted.

## Context
- The assessment asks for a simple, well-reasoned solution (section 5) within limited time.
- Customer and product management is already implemented by another developer (section 6), but no API for it is provided. The assessment allows modifying the provided data structures (section 3).
- The application may run as several instances, and several customers may act at the same time (section 5).
- Stock must be up to date and decremented synchronously when an order is created. Concurrent writes to stock must be safe.

## Decision
- The Orders application is a modular monolith built from one codebase and run as two kinds of processes:
  - API: any number of instances, handles orders, payments and refunds in parallel.
  - Worker: background work that must not depend on incoming requests (order expiry, sending messages, payment and refund reconciliation).
- Inside the monolith, payments and messages are separate modules with their own interfaces. They can be extracted into services later if their load needs to be scaled separately.
- The database is shared with the existing customer and product modules, whether they are part of this monolith or separate services.
- Access to tables of other modules (customers, products, coupons) is isolated in a few dedicated places, one per concern (for example catalogue, stock, coupons). Order logic does not query those tables directly.
- This access is SQL and takes part in the caller's database transaction. It is not transport-agnostic: moving to an HTTP or gRPC API of another service changes its interface and the order flow around it (see Consequences).
- Operations on stock and coupons are identified by the order, so the order id can serve as an idempotency key when they move behind a remote API.
- Creating a payment is idempotent for the client; creating an order is not (ADR 0007).
- Order creation, stock reservation, coupon redemption and queuing of the notification message run in one database transaction.

## Alternatives considered
- Integration with customer and product modules through their API (in production, separate services with their own databases; locally, a mock). Rejected for this assessment: stock and coupon changes then happen in another service, so order creation is no longer one transaction. It needs a saga (see below). In addition, no API is provided, and designing another team's API is outside the scope (section 6).
- Local copy of catalogue data from Kafka topics. Rejected: stock must be decremented synchronously by its owner; an eventually consistent copy cannot guarantee that.
- Microservices with sagas (a sequence of local steps with compensating actions). Rejected for this assessment: it needs extra order states, persisted saga state, a recovery worker, compensations and reservation TTLs on the stock side. That roughly doubles the work on order creation for no benefit within the scope.

## Consequences
- Simple and atomic: an order is either created with its reservation and coupon, or not at all.
- Orders depends on the schema of other modules. The dependency is limited to the dedicated places.
- Correctness of stock relies on every module writing stock atomically, not read-then-write (see `assumptions.md`).
- Moving customer and product modules behind a remote API requires:
  - new implementations of catalogue, stock and coupon access with a different interface (no shared transaction, idempotency key per call);
  - compensating actions in the order flow (release stock, restore coupon);
  - persisted saga state and a recovery worker;
  - handling of unknown outcomes (timeouts), and reservation TTLs on the stock side;
  - an outbox of events in each extracted service and a message transport for it (for example RabbitMQ or Kafka).

## Scaling the worker
A single worker replica would be a single point of failure: while it is down, expiry, messages and reconciliation stop.
- Implemented: several worker replicas run together. Expiry selects batches with `FOR UPDATE SKIP LOCKED`; payment and refund checks and messages take rows with a lease. Each replica takes rows not taken by others, so load is spread and a failed replica simply stops taking work. No coordination between replicas is needed. Each job can run as its own deployment (`WORKER_JOBS`).
- Not implemented, if ordering per aggregate or contention becomes a problem: each replica owns a partition of the work by aggregate key (for example the order id), similar to partitions in a Kafka consumer group. When a replica fails, its partitions are reassigned to the remaining replicas until it comes back (membership through heartbeats or leases).
