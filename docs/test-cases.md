# Test cases

Positive and negative cases of the Orders module: order creation, coupons, payment, cancel, expiry, refund and messages. The catalogue, products list, customer data and authentication are out of scope. Cases are derived from `docs/order-flow.md`: every edge is a positive case, every forbidden edge and every failure point is a negative case.

One row per case. A case that needs several steps, time control or provider failures is described in its own file in `docs/tests/`, linked from the row. Data refers to `seed/001_reference_data.sql` (customers `C…`, products `P…`, coupon codes).

**Level** is where the case is automated:

- `unit`: a pure function, no database;
- `int`: the Nest application with real PostgreSQL; payment and mail providers replaced by in-process fakes; jobs called directly; time moved by shifting `created_at` and `next_attempt_at` in the database;
- `e2e`: Playwright in the browser against the whole stack: API, worker, mock payment and mail providers, frontend.

## Scenario files

| File | Level | Cases |
|---|---|---|
| [01-webhook-edge-cases](tests/01-webhook-edge-cases.md) | int | D6, D9, E2, E3, E4, E6, E9 |
| [02-payment-reconciliation](tests/02-payment-reconciliation.md) | int | D8, E7, E8, E10, F4 |
| [03-lazy-expiry](tests/03-lazy-expiry.md) | int | F5, F10, F11, F12, G8, K8 |
| [04-refund-retries](tests/04-refund-retries.md) | int | H3, H6, H8, H9, H10 |
| [05-message-delivery-retries](tests/05-message-delivery-retries.md) | int | I3, I4, I5, I6, I16 |
| [06-concurrency](tests/06-concurrency.md) | int | C9, C13, D7, D13, E5, F6, F7, G6, H5, I7, K7 |
| [07-worker-crash-recovery](tests/07-worker-crash-recovery.md) | int | R1, R2, R3 |
| [08-happy-path-pay](tests/08-happy-path-pay.md) | e2e | B1, B18, D1, D2, D4, I1, I2 |
| [09-cancel-with-pending-payment](tests/09-cancel-with-pending-payment.md) | e2e | G1, G2, G3, G7 |
| [10-expiry-by-timer](tests/10-expiry-by-timer.md) | e2e | F1, F4, F10 |
| [11-refund-paid-order](tests/11-refund-paid-order.md) | e2e | H1, H2, H3 |
| [12-free-order](tests/12-free-order.md) | e2e | B8, D12, H7 |
| [13-resend-failed-messages](tests/13-resend-failed-messages.md) | e2e | I4, I12, I13, I14 |

Single `int` cases without a scenario file are tested by catalogue section in `apps/backend/test/integration/{sections}-{topic}.test.ts` (for example `b-c-order-creation.test.ts`); each test name starts with its case ids.

## U. Pure functions

| # | Function | Level | Expected |
|---|---|---|---|
| U1 | `calculatePercentageHalfUp`, `calculateVatMinor`, `calculatePriceWithVatMinor` | unit | Half-up rounding at .5 and just below; zero amount and zero rate give 0 |
| U2 | `calculateOrderAmounts` | unit | Coupon on all items and on one category; 100% coupon gives total 0; several lines; discount before VAT; rounding per line; totals equal the sums of the lines |
| U3 | `calculateAvailableQuantity` | unit | Selling out of stock allowed or not; stock 0; negative stock |
| U4 | `calculateOrderExpiresAt` | unit | Creation time plus 10 minutes for New; none for other statuses |
| U5 | `toAvailablePaymentProviders` | unit | Not New or window over → none; total 0 → `free` only; payment in progress → its provider only; otherwise all configured providers |
| U6 | `canTransition`, `transitionSources`, `ALLOWED_TRANSITIONS` | unit | Full 5 × 5 matrix: only the edges of `order-flow.md` section 1 are allowed |
| U7 | Amount and currency check of a succeeded payment | unit | Same amount and currency → match; different amount, different currency, unknown currency → mismatch |
| U8 | Webhook signature check of the mock payment provider | unit | Valid; wrong secret; changed body; missing, malformed or too old header → rejected |
| U9 | Error classification of the mock mail provider | unit | 5xx, 408, 429, network error → temporary; 422 → permanent `recipient_rejected`; other 4xx → permanent `internal` |
| U10 | Retry delay of messages | unit | 60 s after the first failure, 120 s after the second; failed after 3 attempts |
| U11 | `formatMinor`, `formatOrderNumber` | unit | GBP and EUR, zero, thousands; order number grouping |
| U12 | `escapeHtml` in messages | unit | `<`, `>`, `&`, `"`, `'` escaped; product name with HTML rendered as text |
| U13 | `getOrderMessageKeys` | unit | Keys of `order-flow.md` section 4 |

U7 and U10 are now private parts of a service and a job; they are moved to `helpers` to be tested.

Frontend helpers (vitest):

| # | Helper | Level | Expected |
|---|---|---|---|
| U14 | `to-order-poll-interval` | unit | Fast polling while a payment or refund is in progress; New order polled no later than its `expiresAt`; no polling for other statuses or without an order |
| U15 | `is-payment-window-over` | unit | Before, at and after `expiresAt` |
| U16 | `format-countdown` | unit | Minutes and seconds, seconds rounded up; past `expiresAt` gives `0:00`; no `expiresAt` gives none |
| U17 | `to-payment-notice-status` | unit | Paid or Refunded → succeeded; otherwise the status of the last payment; no payments → none |
| U18 | `to-failed-messages-view` | unit | Reasons ordered by priority; empty list |
| U19 | `to-max-item-quantity` | unit | Limited by available quantity and the API limit, minus the quantity already in the basket; never negative |

## B. Order creation — positive

| # | Case | Data | Level | Expected |
|---|---|---|---|---|
| B1 | One item, no coupon | C001, P001 ×1 | int, e2e | Order New; GBP; VAT 20%; stock P001 −1 |
| B2 | Several items, different quantities | C002, P001 ×2, P002 ×1, P003 ×5 | int | EUR; VAT 23%; stock decreased per item |
| B3 | Country and currency are independent | C003 (GB/EUR), C004 (IE/GBP) | int | VAT from the country, prices from the currency |
| B4 | Coupon for all products | C001, ALLITEMS10, P001 + P002 | int | 10% on every line, before VAT |
| B5 | Coupon for one category | C001, FURNITUR20, P001 + P002 | int | 20% on P001 only |
| B6 | Coupon for category "other" | C004, OTHERCAT30, P003 + P001 | int | 30% on P003 only |
| B7 | Category coupon, no matching item | C001, FURNITUR20, P002 only | int | Accepted; discount 0; coupon used |
| B8 | 100% coupon | C004, FREEORD100 | int, e2e | Total 0; order New; only provider offered is `free` → [12-free-order](tests/12-free-order.md) |
| B9 | Same code at two customers | C001 and C002, SHAREDCODE | int | Each gets their own terms; using one does not affect the other |
| B10 | Coupon is marked used | any coupon | int | `expired = true` in the same transaction |
| B11 | Snapshot is stored | B2 | int | Names, categories, prices, coupon terms, VAT rate, currency and country in the order |
| B12 | Last unit | P007 ×1 | int | Order created; stock 0 |
| B13 | Selling allowed, stock 0 | P009 ×2 | int | Order created; stock −2 |
| B14 | Selling allowed, quantity above stock | P010 ×5 | int | Order created; stock −3 |
| B15 | Rounding | P011 ×3 with ALLITEMS10, GB and IE | int | Same amounts as U2 for the same input |
| B16 | Repeated create request | any | int | A second order is created (accepted risk, ADR 0007); a repeated coupon is rejected |
| B18 | Message on creation | any | int, e2e | "Order created" queued in the same transaction; lists items, totals and the payment deadline |
| B19 | Order preview | C001, P001 + P011 ×3 + P005 + P008 + unknown product, ALLITEMS10 | int | Priced lines and totals equal those of the order created from the same available items; P005, P008 and the unknown product listed as unavailable with their codes; stock and coupon unchanged; used or unknown coupon rejected |

## C. Order creation — negative

Every rejection leaves no trace: no order, no message, stock and coupons unchanged.

| # | Case | Data | Level | Expected |
|---|---|---|---|---|
| C1 | Unknown email | unknown@example.com | int | `CUSTOMER_NOT_FOUND` |
| C2 | No items | C001 | int | `VALIDATION_FAILED` |
| C3 | Quantity out of range | P001 ×0, ×−1, ×10 001 | int | `VALIDATION_FAILED` |
| C4 | Unknown product | P999 | int | `PRODUCT_NOT_FOUND` |
| C5 | No price in the customer's currency | C001 + P005; C002 + P004 | int | `PRODUCT_PRICE_UNAVAILABLE` |
| C6 | No prices at all | P006 | int | `PRODUCT_PRICE_UNAVAILABLE` |
| C7 | Not enough stock, selling not allowed | P008 ×1; P007 ×2 | int | `INSUFFICIENT_STOCK` |
| C8 | One item fails, others are fine | P001 ×1 + P008 ×1 | int | Rejected; P001 stock unchanged |
| C9 | Race for the last unit | two orders P007 ×1 at once | int | → [06-concurrency](tests/06-concurrency.md) |
| C10 | Unknown coupon code | C001, NOSUCHCODE | int | `COUPON_NOT_FOUND` |
| C11 | Coupon of another customer | C001, ELECTRON25 (Bob's) | int | `COUPON_NOT_FOUND` |
| C12 | Used coupon | C001, USEDCOUP15 | int | `COUPON_ALREADY_USED` |
| C13 | Race for one coupon | two orders C001 + ALLITEMS10 at once | int | → [06-concurrency](tests/06-concurrency.md) |
| C14 | Same product twice in one request | P001 ×1, P001 ×2 | int | `VALIDATION_FAILED` |
| C15 | Currency or country in the request body | any | int | `VALIDATION_FAILED` (unknown fields are not allowed); the customer record is the only source |
| C16 | More than 100 lines | C001 | int | `VALIDATION_FAILED` |

## D. Payment — positive

| # | Case | Level | Expected |
|---|---|---|---|
| D1 | Start a payment on a new order | int, e2e | Payment Pending; provider called with idempotency key and merchant reference; checkout URL returned |
| D2 | Success webhook | int, e2e | Payment Succeeded; order Paid; "order confirmed" queued; event recorded |
| D3 | Failure webhook | int | Payment Failed; order stays New; a new payment can be started |
| D4 | Fails at provider A, succeeds at provider B | int, e2e | Two payments; order Paid → [08-happy-path-pay](tests/08-happy-path-pay.md) |
| D5 | Customer cancels at the provider checkout | int | Payment Canceled; a new payment can be started |
| D6 | Duplicate webhook | int | → [01-webhook-edge-cases](tests/01-webhook-edge-cases.md) |
| D7 | Repeated "start payment" while one is in progress | int | → [06-concurrency](tests/06-concurrency.md) |
| D8 | Webhook lost | int | → [02-payment-reconciliation](tests/02-payment-reconciliation.md) |
| D9 | Our API down when the webhook arrives | int | → [01-webhook-edge-cases](tests/01-webhook-edge-cases.md) |
| D10 | Amount sent to the provider | int | Equals the order total computed from the snapshot, in the order currency |
| D11 | Customer cancels a pending payment through the API | int | `POST /orders/:id/payments/:paymentId/cancel`: payment Canceled at the provider and in the database; a new payment can be started |
| D12 | Pay a zero-total order | int, e2e | Order Paid at once with `free` or any other provider name; no provider call → [12-free-order](tests/12-free-order.md) |
| D13 | Pay with A while a payment with B is in progress | int | → [06-concurrency](tests/06-concurrency.md) |

## E. Payment — negative

| # | Case | Level | Expected |
|---|---|---|---|
| E1 | Start a payment on an order that is not New | int | `ORDER_NOT_PAYABLE`, `invalid_status` |
| E2 | Invalid webhook signature | int | → [01-webhook-edge-cases](tests/01-webhook-edge-cases.md) |
| E3 | Webhook with an unknown merchant reference | int | → [01-webhook-edge-cases](tests/01-webhook-edge-cases.md) |
| E4 | Succeeded with an amount or currency different from ours | int | → [01-webhook-edge-cases](tests/01-webhook-edge-cases.md) |
| E5 | Two payments succeed for one order | int | → [06-concurrency](tests/06-concurrency.md) |
| E6 | Events out of order (failure after success) | int | → [01-webhook-edge-cases](tests/01-webhook-edge-cases.md) |
| E7 | Provider answer lost on start | int | → [02-payment-reconciliation](tests/02-payment-reconciliation.md) |
| E8 | Provider unreachable when a payment is started | int | → [02-payment-reconciliation](tests/02-payment-reconciliation.md) |
| E9 | Webhook arrives before the response to "create payment" | int | → [01-webhook-edge-cases](tests/01-webhook-edge-cases.md) |
| E10 | Provider fails to cancel a payment | int | → [02-payment-reconciliation](tests/02-payment-reconciliation.md) |
| E11 | Unknown provider name | int | 400; no payment row |
| E12 | `free` for a non-zero order | int | 400 unknown provider; no payment row |
| E13 | Cancel a payment that is not Pending | int | Succeeded or Failed → `PAYMENT_NOT_CANCELABLE`; already Canceled → returned unchanged |
| E14 | Cancel a payment of another order | int | `PAYMENT_NOT_FOUND` |

## F. Expiry

| # | Case | Level | Expected |
|---|---|---|---|
| F1 | New order older than 10 minutes, expiry job | int, e2e | Expired; stock returned; coupon not returned; "order expired" queued → [10-expiry-by-timer](tests/10-expiry-by-timer.md) |
| F2 | New order younger than 10 minutes | int | Unchanged |
| F3 | Paid, Canceled or Refunded order older than 10 minutes | int | Unchanged |
| F4 | Expiry with a payment in progress | int, e2e | Payment canceled at the provider by the payment check |
| F5 | Success arrives after the order was expired | int | → [03-lazy-expiry](tests/03-lazy-expiry.md) |
| F6 | Success and expiry at the same moment | int | → [06-concurrency](tests/06-concurrency.md) |
| F7 | Two worker replicas | int | → [06-concurrency](tests/06-concurrency.md) |
| F8 | Expiry of an order with negative stock (P009) | int | Stock returned from negative |
| F9 | Expiry uses database time | int | An order whose `created_at` is 10 minutes behind database `now()` expires regardless of the application clock |
| F10 | Order past its 10 minutes is read before the job ran | int, e2e | → [03-lazy-expiry](tests/03-lazy-expiry.md) |
| F11 | Payment started after the 10 minutes, before the job ran | int | → [03-lazy-expiry](tests/03-lazy-expiry.md) |
| F12 | Success applied after the 10 minutes, before the job ran | int | → [03-lazy-expiry](tests/03-lazy-expiry.md) |

## G. Cancel

| # | Case | Level | Expected |
|---|---|---|---|
| G1 | Cancel a new order | int, e2e | Canceled; stock returned; coupon returned; "order canceled" queued |
| G2 | Returned coupon is usable again | int, e2e | New order with the same coupon succeeds |
| G3 | Cancel with a payment in progress | int, e2e | → [09-cancel-with-pending-payment](tests/09-cancel-with-pending-payment.md) |
| G4 | Cancel an order that is not New | int | `INVALID_STATUS_TRANSITION` |
| G5 | Repeated cancel | int | Second request `INVALID_STATUS_TRANSITION`; stock and coupon returned once |
| G6 | Cancel and expiry at the same moment | int | → [06-concurrency](tests/06-concurrency.md) |
| G7 | Payment succeeds after cancel | int, e2e | → [09-cancel-with-pending-payment](tests/09-cancel-with-pending-payment.md) |
| G8 | Cancel after the 10 minutes, before the job ran | int | → [03-lazy-expiry](tests/03-lazy-expiry.md) |

## H. Refund

| # | Case | Level | Expected |
|---|---|---|---|
| H1 | Request a refund for a paid order | int, e2e | Refund Pending; order stays Paid |
| H2 | Refund confirmed | int, e2e | Order Refunded; "order refunded" queued; stock and coupon not returned → [11-refund-paid-order](tests/11-refund-paid-order.md) |
| H3 | Refund failed | int, e2e | Order stays Paid; a new refund can be requested → [04-refund-retries](tests/04-refund-retries.md) |
| H4 | Refund for an order that is not Paid | int | `ORDER_NOT_REFUNDABLE` |
| H5 | Second refund while one is in progress | int | → [06-concurrency](tests/06-concurrency.md) |
| H6 | Duplicate refund webhook | int | No change; answered with success → [04-refund-retries](tests/04-refund-retries.md) |
| H7 | Refund of an order with zero total | int, e2e | Order Refunded at once, no provider call → [12-free-order](tests/12-free-order.md) |
| H8 | Refund webhook lost | int | → [04-refund-retries](tests/04-refund-retries.md) |
| H9 | Automatic refund fails | int | → [04-refund-retries](tests/04-refund-retries.md) |
| H10 | Provider unreachable when a customer refund is requested | int | → [04-refund-retries](tests/04-refund-retries.md) |

## I. Messages

| # | Case | Level | Expected |
|---|---|---|---|
| I1 | Message on every status change | int, e2e | Queued in the same transaction as the change; nothing queued when the change is rejected |
| I2 | Worker sends a message | int, e2e | Provider called with the message id as idempotency key; message Sent |
| I3 | Temporary failure | int | → [05-message-delivery-retries](tests/05-message-delivery-retries.md) |
| I4 | Permanent failure | int, e2e | → [05-message-delivery-retries](tests/05-message-delivery-retries.md) |
| I5 | Retries exhausted | int | → [05-message-delivery-retries](tests/05-message-delivery-retries.md) |
| I6 | Repeated request with the same key | int | → [05-message-delivery-retries](tests/05-message-delivery-retries.md) |
| I7 | Two worker replicas | int | → [06-concurrency](tests/06-concurrency.md) |
| I8 | Statement requested | int | Any order status; 202; the message lists the order, items, totals and payments |
| I9 | Customer changed email | int | Next messages go to the new email |
| I10 | Statement requested twice | int | Two messages |
| I11 | Statement of another customer's order | int | `ORDER_NOT_FOUND` |
| I12 | Message about the order failed | int, e2e | Listed in the order with its reason; statements not listed |
| I13 | Send failed messages again | int, e2e | → [13-resend-failed-messages](tests/13-resend-failed-messages.md) |
| I14 | Send again with nothing failed | int, e2e | 202; nothing changes |
| I15 | Failed messages of another customer's order | int | `ORDER_NOT_FOUND` |
| I16 | Response of the mail provider lost | int | → [05-message-delivery-retries](tests/05-message-delivery-retries.md) |
| I17 | Product name with HTML | int | Escaped in the message body |

## J. Order views

| # | Case | Level | Expected |
|---|---|---|---|
| J1 | List of a customer's orders | int | All orders of the customer, any status; no orders of others |
| J2 | Details after catalogue changes | int | Price, name, category or coupon changed later; the order shows the snapshot |
| J3 | Status counts | int | Completed and abandoned computed from orders; abandoned = Expired or Canceled |
| J4 | Order of the list | int | New orders first, then all others; newest first within each group |
| J5 | Unpaid count | int | Only New orders of the customer; overdue orders expired first |

## K. Coupon changes

Every rejection leaves no trace: coupons and totals unchanged.

| # | Case | Data | Level | Expected |
|---|---|---|---|---|
| K1 | Apply a coupon | ALLITEMS10 | int | Coupon used; totals recalculated |
| K2 | Replace the coupon | FURNITUR20 → ALLITEMS10 | int | New coupon used; previous coupon returned |
| K3 | Apply the coupon already on the order | same code | int | No change |
| K4 | Remove the coupon | `couponCode: null` | int | Coupon returned; no discount; repeated removal changes nothing |
| K5 | Change the coupon of an order that is not New | Canceled, Paid, Expired | int | `ORDER_NOT_EDITABLE` |
| K6 | Expiry time after a coupon change | any change | int | Still 10 minutes from creation |
| K7 | Coupon change and cancel at the same moment | | int | → [06-concurrency](tests/06-concurrency.md) |
| K8 | Change the coupon after the 10 minutes, before the job ran | any change | int | → [03-lazy-expiry](tests/03-lazy-expiry.md) |
| K9 | Change the coupon with a payment in progress | ALLITEMS10 | int | `ORDER_NOT_EDITABLE`, `payment_in_progress` |
| K10 | Unknown, used or another customer's coupon | NOSUCHCODE, USEDCOUP15, ELECTRON25 | int | `COUPON_NOT_FOUND` or `COUPON_ALREADY_USED`; the current coupon stays |

## O. Ownership

The customer is identified by the `x-customer-email` header.

| # | Case | Level | Expected |
|---|---|---|---|
| O1 | Another customer's order on every endpoint: details, coupon, cancel, payments create and cancel, refunds, statement, failed messages, resend | int | `ORDER_NOT_FOUND`, the same as for an unknown order; nothing changes |
| O2 | No header | int | `CUSTOMER_EMAIL_REQUIRED` |
| O3 | Malformed order or payment id | int | `ORDER_NOT_FOUND` or `PAYMENT_NOT_FOUND`, never 500 |

## R. Worker recovery

| # | Case | Level | Expected |
|---|---|---|---|
| R1 | Worker stops while checking payments | int | → [07-worker-crash-recovery](tests/07-worker-crash-recovery.md) |
| R2 | Worker stops while checking refunds | int | → [07-worker-crash-recovery](tests/07-worker-crash-recovery.md) |
| R3 | Worker stops while sending messages or expiring orders | int | → [07-worker-crash-recovery](tests/07-worker-crash-recovery.md) |

## Open questions

- **Job intervals in e2e.** The worker runs with fixed intervals: expiry every 10 seconds, payment and refund checks every 10 seconds with the first payment check 60 seconds after creation, messages every 60 seconds. An e2e step that waits for a job can take a minute. Not decided: make the intervals configurable for the e2e worker, or check the queued state in the database instead of waiting for the job.
