# ADR 0005: Mapping of the provided data structures to the schema

## Status
Accepted.

## Context
The assessment provides customer and product structures owned by other modules (section 6) and allows changing them where appropriate (section 3). They are changed as little as possible; every difference is listed here.

## Decision

| Provided structure | Schema | Reason |
|---|---|---|
| camelCase field names | snake_case column names | PostgreSQL naming convention |
| `customer.discountCoupons[]` | table `coupons`, primary key `(customer_id, code)` | A coupon is redeemed with one conditional `UPDATE`; inside a JSON array that is fragile |
| `coupon.code: string` | `CHAR(10)` | Coupon codes have a fixed length of 10 characters (own decision, not in the assessment) |
| `coupon.expired` | unchanged | Read as "already used" (see `assumptions.md`) |
| `product.priceList { gbpMinor, eurMinor }` | `products.gbp_minor`, `products.eur_minor` | A nested one-to-one object needs no separate table; the `_minor` suffix keeps the unit |
| `product.category: null` | `'other'`, `NOT NULL` | Removes the ambiguity of coupons with `category: null`; pending customer confirmation |
| `customer.completedOrdersCount`, `customer.abandonedOrdersCount` | not stored | Computed from `orders`: counts by order status (`GET /orders/status-counts`), shown on the orders page |
| `product.name` | trigram index `products_name_search` (extension `pg_trgm`) | Catalogue search by parts of words; adds an index only, the structure is unchanged |

## Consequences
- Seed data is converted when loaded: camelCase to snake_case, `discountCoupons` to rows of `coupons`, `priceList` to two columns, `category: null` to `'other'`.
- If the customer confirms a different meaning of `category: null`, products go back to a nullable category.
