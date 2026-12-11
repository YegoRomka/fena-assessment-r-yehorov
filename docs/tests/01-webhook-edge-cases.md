# Webhook edge cases

**Goal.** A webhook is untrusted input: it is verified, applied at most once, never moves a payment out of a final status, and a wrong amount never pays an order.

**Level.** int.

**Data.** C001; P001 ×1; a Pending payment at `mock_a` created through the API. A fresh order for every row.

**Control.** The test builds and signs webhooks itself. The fake payment provider is an HTTP server in the test process; it can run a hook before it answers "create payment".

## Steps

| # | Action | Expected |
|---|---|---|
| 1 | Unknown provider in the URL | 404 `NOT_FOUND` |
| 2 | "succeeded" with no signature, a malformed one, a wrong secret, a changed body, a timestamp outside the tolerance | 400 `INVALID_WEBHOOK_SIGNATURE` each; no event row; payment Pending |
| 3 | Signed body that is not JSON, or JSON without `data` | 400; no event row |
| 4 | Signed event of an unsupported type | 200; ignored; no event row |
| 5 | Signed "succeeded" for an unknown merchant reference, and one that is not a UUID | 200; nothing stored |
| 6 | Signed "succeeded" | Payment Succeeded; order Paid; one event row; message `order:{id}:paid` |
| 7 | The same event again | 200; no change; still one event row and one message |
| 8 | Signed "failed" for the same payment with a new event id | 200; payment stays Succeeded; order stays Paid |
| 9 | "succeeded" with amount +1 minor unit | Order stays New; payment Succeeded with the charged amount stored; automatic refund `amount_mismatch` |
| 10 | "succeeded" in another order currency | Same as step 9, the charged currency stored |
| 11 | "failed" with a different amount | Payment Failed; the amount not overwritten |
| 12 | "succeeded" with a provider payment id other than the recorded one | 200; ignored; payment Pending |
| 13 | The provider sends "succeeded" before it answers "create payment" | Order Paid; the create response does not move the payment back to Pending; `checkoutUrl` null; provider payment id stored |

A webhook that arrives while the API is down is delivered again by the provider; the failed attempt rolled back, so the repeat is a first delivery (steps 6–7).

## Cases

D6, D9, E2, E3, E4, E6, E9.
