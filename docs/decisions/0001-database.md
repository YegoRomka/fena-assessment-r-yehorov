# ADR 0001: PostgreSQL as the primary database

## Status

Accepted (working decision, to be reviewed with the team).

## Context

The assessment leaves the database choice open (section 2). The Orders module needs:

- one transaction spanning the order, its items, stock reservation, coupon redemption and the notification message;
- atomic conditional updates for stock and order status, and safe batch selection for several workers;
- referential integrity between orders, payments and reference data.

## Decision

Use PostgreSQL 19.

## Reasons

- Transactions across several tables work out of the box. MongoDB multi-document transactions require a replica set or a sharded cluster.
- Conditional `UPDATE ... WHERE` and `FOR UPDATE SKIP LOCKED` are first-class and well documented.
- Foreign keys, unique and partial unique indexes enforce structural rules (for example "at most one payment in progress per order"). Business rules are enforced in the service code; `CHECK` constraints are not used.
- `JSONB` covers raw provider payloads without a separate document store.

## Alternatives considered

- MongoDB: workable, but multi-document transactions need a replica set, and the atomic patterns used here are less direct. The data is relational, so the document model adds no benefit.

## Consequences

- The database is shared with the customer and product modules (ADR 0003).
- The schema is drafted as plain SQL for analysis; the final migrations are written with the ORM's migration tool (ADR 0002).
