# Seed data

Test data generated for this project; the assessment provides the data structures only.

`001_reference_data.sql` contains customers, products and coupons. VAT rates are reference data required to create orders, so they are created by a migration, not by the seed. The rows cover the combinations of parameters used by the test cases in `docs/test-cases.md`: every country and currency pair, every product category, every price list variant, stock levels with and without selling out of stock, and coupons of every kind.

`002_catalogue_products.sql` adds 150 generated products (`P100`–`P249`) so the catalogue has enough rows to scroll. `pnpm db:seed` loads it; integration tests load only `001_reference_data.sql`, so their expectations do not change.

No orders are seeded. Tests and scenarios create the orders they need.

Load after the migrations, on an empty database:

```
pnpm db:migrate
pnpm db:seed
```
