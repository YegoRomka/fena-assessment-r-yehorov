# Happy path: create and pay

**Goal.** A customer creates an order in the interface, a first payment fails, a second one with another provider succeeds, and both emails are sent.

**Level.** e2e.

**Data.** C001 (alice@example.com, GB/GBP); P001 ×1.

**Control.** Mock payment providers `mock_a` and `mock_b` in normal mode; mock mail provider in normal mode.

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | Sign in as C001, add P001 ×1 to the basket, place the order | Order page: status New, total £540.00 (£450.00 + VAT 20%), countdown from 10:00, providers `mock_a` and `mock_b` offered |
| 2 | Database | Stock P001 −1; message `order:{id}:created` Pending |
| 3 | Pay with `mock_a`; on the checkout page choose "Fail" | Back on the order page: notice "payment failed"; order New; providers offered again |
| 4 | Pay with `mock_b`; choose "Succeed" | Notice "payment succeeded"; status Paid; countdown, pay, cancel and coupon actions gone |
| 5 | Database | Two payments: `mock_a` Failed, `mock_b` Succeeded with the order total; message `order:{id}:paid` Pending |
| 6 | Run the messages job | Both messages Sent; the mock mail provider lists "order created" and "order confirmed" for alice@example.com with items and totals |
| 7 | Open the order list | The order shown as Paid; unpaid count does not include it |

## Cases

B1, B18, D1, D2, D4, I1, I2.
