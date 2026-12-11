# Test cases

Positive and negative flows of the Orders module, at all levels (UI, API, database, provider). They are the basis for automated tests. Data refers to `seed/001_reference_data.sql` (customers `C…`, products `P…`, coupon codes).

## A. Catalogue

| # | Case | Data | Expected |
|---|---|---|---|
| A1 | GBP customer sees the catalogue | C001 | Products with a GBP price; P005 (EUR only) and P006 (no prices) hidden |
| A2 | EUR customer sees the catalogue | C002 | Products with an EUR price; P004 (GBP only) and P006 hidden |
| A3 | Prices are in the customer's currency | C003 (GB/EUR) | EUR prices, although the country is GB |
| A4 | Out-of-stock product, selling not allowed | P008 | Shown as out of stock (UI) |
| A5 | Available coupons | C001 | Only coupons of this customer that are not used; USEDCOUP15 and other customers' coupons not listed |

## B. Order creation — positive

| # | Case | Data | Expected |
|---|---|---|---|
| B1 | One item, no coupon | C001, P001 ×1 | Order new; GBP; VAT 20%; stock P001 −1 |
| B2 | Several items, different quantities | C002, P001 ×2, P002 ×1, P003 ×5 | EUR; VAT 23%; stock decreased per item |
| B3 | Country and currency are independent | C003 (GB/EUR), C004 (IE/GBP) | VAT from the country, prices from the currency |
| B4 | Coupon for all products | C001, ALLITEMS10, P001 + P002 | 10% on every line, before VAT |
| B5 | Coupon for one category | C001, FURNITUR20, P001 + P002 | 20% on P001 only |
| B6 | Coupon for category "other" | C004, OTHERCAT30, P003 + P001 | 30% on P003 only |
| B7 | Category coupon, no matching item | C001, FURNITUR20, P002 only | Accepted; discount 0; coupon consumed |
| B8 | 100% coupon | C004, FREEORD100 | Total 0; order paid at once, no payment at the provider |
| B9 | Same code at two customers | C001 and C002, SHAREDCODE | Each gets their own terms; using one does not affect the other |
| B10 | Coupon is marked used | any coupon | `expired = true` in the same transaction |
| B11 | Snapshot is stored | B2 | Names, categories, prices, coupon terms, VAT rate, currency and country in the order |
| B12 | Last unit | P007 ×1 | Order created; stock 0 |
| B13 | Selling allowed, stock 0 | P009 ×2 | Order created; stock −2 |
| B14 | Selling allowed, quantity above stock | P010 ×5 | Order created; stock −3 |
| B15 | Rounding | P011 ×3 with ALLITEMS10, GB and IE | Discount and VAT per line, VAT on the line after discount; half-up rounding to whole minor units per line; totals equal the sums of the lines |
| B16 | Repeated create request | any | A second order is created (accepted risk, ADR 0007); a repeated coupon is rejected |
| B18 | Message on creation | any | Message queued in the same transaction; lists items, totals and the payment deadline |
| B19 | Order preview | C001, P001 + P011 ×3 + P005 + P008 + unknown product, ALLITEMS10 | Priced lines and totals equal those of the order created from the same available items; P005, P008 and the unknown product listed as unavailable with their codes; stock and coupon unchanged; used or unknown coupon rejected |

## C. Order creation — negative

Every rejection leaves no trace: no order, stock and coupons unchanged.

| # | Case | Data | Expected |
|---|---|---|---|
| C1 | Unknown email | unknown@example.com | Rejected: customer not found |
| C2 | No items | C001 | Rejected |
| C3 | Quantity zero or negative | P001 ×0, ×−1 | Rejected |
| C4 | Unknown product | P999 | Rejected |
| C5 | No price in the customer's currency | C001 + P005; C002 + P004 | Rejected |
| C6 | No prices at all | P006 | Rejected |
| C7 | Not enough stock, selling not allowed | P008 ×1; P007 ×2 | Rejected |
| C8 | One item fails, others are fine | P001 ×1 + P008 ×1 | Rejected; P001 stock unchanged |
| C9 | Race for the last unit | two orders P007 ×1 at once | One succeeds, the other rejected; stock 0, never −1 |
| C10 | Unknown coupon code | C001, NOSUCHCODE | Rejected |
| C11 | Coupon of another customer | C001, ELECTRON25 (Bob's) | Rejected as unknown |
| C12 | Used coupon | C001, USEDCOUP15 | Rejected |
| C13 | Race for one coupon | two orders C001 + ALLITEMS10 at once | One succeeds, the other rejected |
| C14 | Same product twice in one request | P001 ×1, P001 ×2 | Rejected as an invalid request (API validation) |
| C15 | Currency or country in the request body | any | Rejected as an invalid request (unknown fields are not allowed); the customer record is the only source |

## D. Payment — positive

| # | Case | Expected |
|---|---|---|
| D1 | Start a payment on a new order | Payment in progress; provider called with idempotency key and merchant reference |
| D2 | Success webhook | Payment succeeded; order paid; message queued; event logged |
| D3 | Failure webhook | Payment failed; order stays new; a new payment can be started |
| D4 | Fails at provider A, succeeds at provider B | Two payments; order paid |
| D5 | Customer cancels at the provider | Payment canceled; a new payment can be started |
| D6 | Duplicate webhook | No change; answered with success |
| D7 | Repeated "start payment" while one is in progress | The same payment returned |
| D8 | Webhook lost | Reconciliation finds the result and applies it |
| D9 | Our API down when the webhook arrives | Provider retries; result applied once |
| D10 | Amount sent to the provider | Equals the order total computed from the snapshot |

## E. Payment — negative

| # | Case | Expected |
|---|---|---|
| E1 | Start a payment on an order that is not new | Rejected |
| E2 | Invalid webhook signature | Rejected; nothing written |
| E3 | Webhook with an unknown merchant reference | Acknowledged, logged; nothing stored |
| E4 | A payment succeeds with an amount or currency different from ours (mock: charge a different amount) | The order stays new; the payment records the charged amount; automatic refund `amount_mismatch`; error logged. A failed or canceled payment with a different amount is applied as usual, with a warning |
| E5 | Two payments succeed for one order | Second one refunded automatically |
| E6 | Events out of order (failure after success) | Ignored: the payment is no longer in progress |
| E7 | Provider answer lost on start | Repeated "pay" or reconciliation repeats the provider call with the same key; if the provider stays unavailable, the payment is marked failed |
| E8 | Provider unreachable when a payment is started (mock stopped) | `PAYMENT_PROVIDER_UNAVAILABLE`; the payment is marked failed (`provider_unavailable`); a payment with another provider can be started at once |

## F. Expiry

| # | Case | Expected |
|---|---|---|
| F1 | New order older than 10 minutes | Expired; stock returned; coupon not returned; message queued |
| F2 | New order younger than 10 minutes | Unchanged |
| F3 | Paid order older than 10 minutes | Unchanged |
| F4 | Expiry with a payment in progress | Payment canceled at the provider |
| F5 | Success arrives after expiry | Automatic refund; order stays expired; customer notified |
| F6 | Success and expiry at the same moment | Exactly one wins; the outcome is consistent |
| F7 | Two worker replicas | Each order expired once; stock returned once |
| F8 | Expiry of an order with negative stock (P009) | Stock returned from negative |
| F9 | Expiry uses database time | Application clock is not used |
| F10 | Order past its 10 minutes is read before the job ran | Details, list, status counts and unpaid count expire it first and show it expired |
| F11 | Payment started after the 10 minutes, before the job ran | Order expired by the request; rejected, `invalid_status` |
| F12 | Success applied after the 10 minutes, before the job ran | Order expired in the same transaction; automatic refund `order_expired` |

## G. Cancel

| # | Case | Expected |
|---|---|---|
| G1 | Cancel a new order | Canceled; stock returned; coupon returned; message queued |
| G2 | Returned coupon is usable again | New order with the same coupon succeeds |
| G3 | Cancel with a payment in progress | Order canceled at once; payment canceled at the provider asynchronously |
| G7 | Payment succeeds after cancel | Automatic refund; order stays canceled; customer notified |
| G4 | Cancel an order that is not new | Rejected |
| G5 | Repeated cancel | No change; stock returned once |
| G6 | Cancel and expiry at the same moment | One wins; stock returned once |
| G8 | Cancel after the 10 minutes, before the expiry job ran | Order expired by the request (stock returned, message queued); cancel rejected as for an expired order; coupon not returned |

## H. Refund

| # | Case | Expected |
|---|---|---|
| H1 | Request a refund for a paid order | Refund in progress; order stays paid |
| H2 | Refund confirmed | Order refunded; message queued; stock and coupon not returned |
| H3 | Refund failed | Order stays paid; a new refund can be requested |
| H4 | Refund for an order that is not paid | Rejected |
| H5 | Second refund while one is in progress | Rejected |
| H6 | Duplicate refund webhook | No change |
| H7 | Refund of an order with zero total (100% coupon) | Order refunded at once, no provider call |
| H8 | Refund webhook lost | Reconciliation reads the refund from the provider and applies the result |

## I. Messages

| # | Case | Expected |
|---|---|---|
| I1 | Message on every status change | Queued in the same transaction as the change |
| I2 | Worker sends a message | File written; message sent |
| I3 | Temporary failure | Retried with increasing delay; sent later |
| I4 | Permanent failure | Failed at once |
| I5 | Retries exhausted | Failed; order unaffected |
| I6 | Repeated request with the same key | One message |
| I7 | Two worker replicas | Each message sent once |
| I8 | Statement requested | Available in any order status; 202; the message lists the order, items, totals and payments |
| I10 | Statement requested twice | Two messages |
| I11 | Statement of another customer's order | Rejected: order not found |
| I9 | Customer changed email | Next messages go to the new email |
| I12 | Message about the order failed | Listed in the order with the reason; statements are not listed |
| I13 | Send failed messages again | Back in the queue with attempts reset and the resend counted; sent on the next run; no duplicate at the provider |
| I14 | Send again with nothing failed | 202; nothing changes |
| I15 | Failed messages of another customer's order | Rejected: order not found |

## J. Order views

| # | Case | Expected |
|---|---|---|
| J1 | List of a customer's orders | All orders of the customer, any status |
| J2 | Details after catalogue changes | Price, name, category or coupon changed later; the order shows the snapshot |
| J3 | Completed and abandoned counts | Computed from orders; abandoned = expired or canceled |
| J4 | Order of the list | New orders first, then all others; newest first within each group |
| J5 | Order of another customer | Not found, same as an unknown order |

## K. Coupon changes

Every rejection leaves no trace: coupons unchanged.

| # | Case | Data | Expected |
|---|---|---|---|
| K1 | Apply a coupon | ALLITEMS10 | Coupon used; discount recomputed |
| K2 | Replace the coupon | FURNITUR20 → ALLITEMS10 | New coupon used; previous coupon returned |
| K3 | Apply the coupon already on the order | same code | No change |
| K4 | Remove the coupon | `couponCode: null` | Coupon returned; no discount; repeated removal changes nothing |
| K5 | Change the coupon of an order that is not new | canceled, paid, expired | Rejected |
| K6 | Expiry time after a coupon change | any change | Still 10 minutes from creation |
| K7 | Coupon change and cancel at the same moment | | One waits for the other; coupons consistent |
| K8 | Change the coupon after the 10 minutes, before the expiry job ran | any change | Order expired by the request; change rejected as for an expired order |

## Open questions

None.
