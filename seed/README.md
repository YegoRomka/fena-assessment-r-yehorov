# Seed data

Test data generated for this project; the assessment provides the data structures only.

`001_reference_data.sql` contains customers, products, coupons and VAT rates. The rows cover the combinations of parameters used by the test cases in `docs/test-cases.md`: every country and currency pair, every product category, every price list variant, stock levels with and without selling out of stock, and coupons of every kind.

No orders are seeded. Tests and scenarios create the orders they need.

Load after the migrations:

```
psql -f db/migrations/001_reference_data.sql ... -f seed/001_reference_data.sql
```
