# Expiry by timer

**Goal.** An unpaid order expires after 10 minutes: the customer sees it expired, its stock comes back, its coupon does not, and a started payment is canceled at the provider.

**Level.** e2e.

**Data.** C001; P007 ×1 (last unit); coupon ALLITEMS10.

**Control.** Instead of waiting 10 minutes, the test moves `orders.created_at` 10 minutes into the past.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | Create an order P007 ×1 with ALLITEMS10 | New; stock P007 0; coupon used |
| 2 | Pay with `mock_a`; return from the checkout without completing it | Payment Pending |
| 3 | Move `created_at` back 10 minutes; reload the order page | Status Expired at once (the read expires it, without waiting for the job); pay, cancel and coupon actions gone |
| 4 | Database | Stock P007 1; ALLITEMS10 still used; message `order:{id}:expired` Pending |
| 5 | Run the payment check (or wait for it) | Payment Canceled at `mock_a` and in the database |
| 6 | Order list | The order shown as Expired; counted as abandoned |

## Cases

F1, F4, F10.
