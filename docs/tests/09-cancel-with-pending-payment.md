# Cancel with a payment in progress

**Goal.** Canceling an order returns its stock and coupon at once, the payment in progress is canceled at the provider later, and a success that still arrives is refunded automatically.

**Level.** e2e.

**Data.** C001; P001 ×1; coupon FURNITUR20.

**Control.** Normal mode. Step 6 completes the checkout in a second tab after the cancel.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | Create an order P001 ×1 with FURNITUR20 | New; discount 20% on P001; coupon used; stock −1 |
| 2 | Pay with `mock_a`; leave the checkout page open in a second tab | Payment Pending |
| 3 | On the order page, cancel the order | Status Canceled; stock returned; FURNITUR20 available again; message `order:{id}:canceled` Pending |
| 4 | Create a new order with FURNITUR20 | Accepted: the returned coupon is usable |
| 5 | Run the payment check (or wait for it) | Payment of the first order Canceled at `mock_a` and in the database |
| 6 | Variant: skip step 5; in the second tab choose "Succeed" | First order stays Canceled; payment Succeeded; automatic refund `order_canceled` Pending, then Succeeded; message `payment:{id}:refunded` queued |

Steps 5 and 6 are alternative endings: run the scenario twice.

## Cases

G1, G2, G3, G7.
