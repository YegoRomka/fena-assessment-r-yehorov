# Free order

**Goal.** An order with total 0 is paid without a payment provider and refunded without one.

**Level.** e2e.

**Data.** C004 (dan@example.com, IE/GBP); P001 ×1; coupon FREEORD100.

**Control.** None. The mock payment providers must receive no call: check their admin pages.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | Create an order P001 ×1 with FREEORD100 | New; total £0.00; only the `free` option offered |
| 2 | Pay | Paid at once; no payment row; no payment at `mock_a` or `mock_b`; message `order:{id}:paid` Pending |
| 3 | Request a refund | Refunded at once; no refund at the providers; message `order:{id}:refunded` Pending |

FREEORD100 stays used after the refund: restore it in the test setup.

## Cases

B8, D12, H7.
