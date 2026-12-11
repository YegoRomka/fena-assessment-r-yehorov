# Refund a paid order

**Goal.** A customer refunds a paid order; a declined refund leaves the order paid and can be requested again.

**Level.** e2e.

**Data.** C002 (bob@example.com, IE/EUR); P002 ×1.

**Control.** `mock_a` refund outcome switched between `fail` and `succeed` (`POST /admin/config`, `refundOutcome`). The mock completes a refund 5 seconds after it is created.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | Create an order P002 ×1, pay with `mock_a`, succeed | Paid; stock −1 |
| 2 | Set `refundOutcome = fail`; request a refund | Refund Pending; order Paid; refund action hidden while pending |
| 3 | Wait for the webhook | Refund Failed; order Paid; refund action available again |
| 4 | Set `refundOutcome = succeed`; request a refund | Second refund Pending, then Succeeded |
| 5 | Order page and database | Status Refunded; stock and coupon not returned; message `order:{id}:refunded` Pending |

## Cases

H1, H2, H3.
