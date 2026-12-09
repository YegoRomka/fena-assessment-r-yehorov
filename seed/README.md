# Seed data

Test data generated for this project; the assessment provides the data structures only.

`001_reference_data.sql` contains customers, products and coupons. VAT rates are reference data required to create orders, so they are created by a migration, not by the seed. The rows cover the combinations of parameters used by the test cases in `docs/test-cases.md`: every country and currency pair, every product category, every price list variant, stock levels with and without selling out of stock, and coupons of every kind.

No orders are seeded. Tests and scenarios create the orders they need.

Load after the migrations, on an empty database:

```
pnpm db:migrate
pnpm db:seed
```
