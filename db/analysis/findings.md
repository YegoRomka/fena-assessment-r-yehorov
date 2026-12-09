# Data structure analysis

Method: requirements R1–R39 (R39 added during the analysis) were listed from the assessment, assumptions and ADRs without looking at the schema. For each one the minimal SQL was written on the current schema (`requirements.sql`, runs on migrations + seed). Then every column was checked: which requirement writes it, which reads it.

- **ok**: read by at least one requirement.
- **write-only**: written, never read by any requirement.
- **duplicate**: always equal to, or derivable from, another column.
- **unused**: neither read nor written.

Lookup tables (`*_status`) are read only to show status names; not listed.

## Column matrix

### customers (provided structure)

| Column           | Written by | Read by           | Verdict |
| ---------------- | ---------- | ----------------- | ------- |
| id               | —          | R3, R10, R18      | ok      |
| name             | —          | —                 | unused  |
| email            | —          | R3, R10, R11, R18 | ok      |
| delivery_country | —          | R3                | ok      |
| order_currency   | —          | R1, R3            | ok      |

### products (provided structure)

| Column                          | Written by   | Read by    | Verdict            |
| ------------------------------- | ------------ | ---------- | ------------------ |
| id                              | —            | R1, R5     | ok                 |
| name                            | —            | R1, R5     | ok                 |
| short_description               | —            | R1         | ok                 |
| in_stock                        | R5, R27, R28 | R1, R5     | ok                 |
| allow_selling_when_out_of_stock | —            | R1, R5     | ok                 |
| category                        | —            | R1, R5     | ok                 |
| gbp_minor, eur_minor            | —            | R1, R2, R5 | ok (see finding 5) |

### coupons (provided structure)

| Column              | Written by | Read by | Verdict |
| ------------------- | ---------- | ------- | ------- |
| customer_id, code   | —          | R6, R28 | ok      |
| expired             | R6, R28    | R6      | ok      |
| discount_percentage | —          | R6      | ok      |
| category            | —          | R6      | ok      |

### orders

| Column                     | Written by                      | Read by                           | Verdict        |
| -------------------------- | ------------------------------- | --------------------------------- | -------------- |
| id                         | R7                              | all order flows                   | ok             |
| customer_id                | R7                              | R10, R11, R18, R28                | ok             |
| status                     | R7, R9, R24, R27, R28, R32, R33 | R11, R17, R18, R19, R26, R29, R33 | ok             |
| delivery_country           | R7                              | R12                               | ok             |
| currency                   | R7                              | R12, R19                          | ok             |
| coupon_code                | R7                              | R8, R12, R28                      | ok             |
| coupon_category            | R7                              | R8, R12                           | ok             |
| coupon_discount_percentage | R7                              | R8, R12                           | ok             |
| vat_rate_percentage        | R7                              | R8, R12                           | ok             |
| created_at                 | R7                              | R11, R26                          | ok             |
| updated_at                 | every status change             | —                                 | **write-only** |

### order_items

| Column               | Written by | Read by      | Verdict |
| -------------------- | ---------- | ------------ | ------- |
| order_id, product_id | R7         | R8, R12, R27 | ok      |
| name                 | R7         | R12          | ok      |
| category             | R7         | R8, R12      | ok      |
| quantity             | R7         | R8, R12, R27 | ok      |
| price                | R7         | R8, R12      | ok      |

### payments

| Column              | Written by | Read by                           | Verdict                            |
| ------------------- | ---------- | --------------------------------- | ---------------------------------- |
| id                  | R19        | R23                               | ok                                 |
| order_id            | R19        | R13, R14, R17, R21, R29, R31      | ok                                 |
| provider            | R19        | R14, R25, R29, R31                | ok                                 |
| provider_payment_id | R20        | R25, R29, R31                     | ok (see finding 2)                 |
| status              | R19, R24   | R13, R14, R17, R21, R25, R29, R31 | ok                                 |
| amount_minor        | R19        | R14, R31                          | ok; derivable from the order (R8)  |
| currency            | R19        | R14                               | **duplicate** of `orders.currency` |
| failure_reason      | R24        | R13, R14                          | ok                                 |
| created_at          | R19        | R13, R14, R25                     | ok                                 |
| updated_at          | R20, R24   | —                                 | **write-only**                     |

### refunds

| Column             | Written by    | Read by       | Verdict                        |
| ------------------ | ------------- | ------------- | ------------------------------ |
| id                 | R30, R31      | R33           | ok                             |
| payment_id         | R30, R31      | R17, R33      | ok                             |
| provider_refund_id | R31           | R39           | ok                             |
| status             | R30, R31, R33 | R17, R33, R34 | ok                             |
| reason             | R30, R31      | R33           | ok                             |
| failure_reason     | R33           | —             | **write-only** (kept, service) |
| created_at         | R30, R31      | R39           | ok                             |
| updated_at         | R31, R33      | —             | **write-only**                 |

### payment_provider_events

| Column                      | Written by | Read by                      | Verdict        |
| --------------------------- | ---------- | ---------------------------- | -------------- |
| provider, provider_event_id | R22, R33   | R22, R33 (unique constraint) | ok             |
| id                          | R22        | —                            | **write-only** |
| payment_id                  | R22        | —                            | **write-only** |
| refund_id                   | R33        | —                            | **write-only** |
| type                        | R22, R33   | —                            | **write-only** |
| payload                     | R22, R33   | —                            | **write-only** |
| received_at                 | R22        | —                            | **write-only** |

Only the deduplication key is used. Everything else is an audit log that no requirement reads.

### messages

| Column                   | Written by | Read by       | Verdict            |
| ------------------------ | ---------- | ------------- | ------------------ |
| id                       | R35        | R36           | ok                 |
| idempotency_key          | R35        | R15, R35, R38 | ok (see finding 4) |
| recipient, subject, body | R35        | R36           | ok                 |
| status                   | R35, R37   | R15, R36, R38 | ok                 |
| attempts                 | R37        | R37, R38      | ok                 |
| next_attempt_at          | R35, R37   | R36           | ok                 |
| last_error               | R37        | R15, R38      | ok                 |
| created_at               | R35        | —             | **write-only**     |
| sent_at                  | R37        | —             | **write-only**     |

## Findings

### Missing or wrong

1. ~~R4: idempotency key is unique across all customers.~~ **Resolved:** order creation is not idempotent; the order id is generated by the backend and the key column is removed (ADR 0007).
2. ~~R25, R29: provider payment id can be missing.~~ **Resolved, no schema change:** a repeated "pay" and reconciliation repeat the provider call with the same idempotency key (ADR 0004).
3. **R18: "completed" is not defined.** **Deferred:** no current flow uses the counters; defined when a feature needs them. The schema supports any definition.

### Awkward queries

4. **R15: messages of an order are found by key prefix** (`LIKE 'order:<id>:%'`), a full scan with the default collation. **Deferred:** no current flow shows message status in the order details. If it is added: exact keys of known events, a pattern index, or a reference column.
5. **R1, R2, R5: price per currency is a column.** **Accepted:** the price is picked by currency only for the catalogue and at order creation; after that every flow works with the price snapshot in the order's currency. Kept as in the provided structure (ADR 0005).
6. **R11: list of orders with totals.** **Decided:** the list shows no total for now. If needed, totals are computed by the same function as the order details; storing the total in the order is the last resort.
7. **R26, R25: no index for the worker queries.** **Resolved:** partial index on unpaid orders by creation time; payments in progress are already covered by the partial unique index. Also added indexes on foreign keys used by lookups (`orders.customer_id`, `payments.order_id`, `refunds.payment_id`); PostgreSQL does not create them automatically.
8. **R7: VAT rate per country is not in the data.** **Resolved:** table of VAT rates with the moment each rate takes effect; a new rate is added in advance, no deployment and no scheduled job needed.

### Write-only and duplicate columns

9. `orders.updated_at`, `payments.updated_at`, `refunds.updated_at`. **Kept** as service columns for support and incident analysis, not used by business flows.
10. `refunds.provider_refund_id`, `refunds.failure_reason`. **Resolved:** refund reconciliation was a missing requirement (R39); it reads `provider_refund_id`. `failure_reason` is kept as a service column.
11. `payment_provider_events`: everything except the deduplication key. **Kept** as the log of provider events, used for disputes and incident analysis instead of a separate logging system (not built in this project). Limitation: the raw payload may contain personal data; retention and cleanup are not implemented.
12. `messages.created_at`, `messages.sent_at`. **Kept** as service columns (support, cleanup of old messages, sending delay).
13. `payments.currency` duplicates `orders.currency`: **kept**, amount and currency are a pair describing what was sent to the provider. `refunds.amount_minor` duplicated `payments.amount_minor`: **removed**, refunds are always full (partial refunds are out of scope); a refund amount is added if partial refunds appear.
14. `customers.name` is not used by any requirement (provided structure).

### Candidates for removal (pending decision)

The project works with mock providers only, so columns kept only for incident analysis may be removed. Nothing is removed yet.

- `payment_provider_events`: everything except the deduplication key `(provider, provider_event_id)`, which would become the primary key: `id`, `payment_id`, `refund_id`, `type`, `payload`, `received_at`.
- `refunds`: `failure_reason`, `updated_at`.
- `payments`: `updated_at`, `currency` (duplicate of `orders.currency`). `failure_reason` stays: R13 and R14 show it to the customer.
- Open: whether `updated_at` is kept everywhere, set by the service, or only in `orders`.
- If removed, update ADR 0004 (Consequences) and finding 11: the event log is no longer kept for disputes and incident analysis.

Write-only does not mean useless: timestamps and the event log help with support and debugging. No listed requirement needs them, so keeping them is a decision, not a requirement.
