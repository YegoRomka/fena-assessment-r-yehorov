# Order flow

How an order moves from creation to its final status, what can happen at each step and what every transition does. The source for the test cases in `test-cases.md`: every edge is a positive case, every forbidden edge and every failure point is a negative case.

Timings are the current values: payment window 10 minutes, expiry, payment and refund checks every 10 seconds, messages every 60 seconds.

## 1. Order

```mermaid
stateDiagram-v2
    [*] --> New: create order
    New --> New: change coupon
    New --> Paid: payment succeeded / total is zero
    New --> Canceled: customer cancels
    New --> Expired: 10 minutes without payment (expiry job)
    Paid --> Refunded: customer refund succeeded
    Canceled --> [*]
    Expired --> [*]
    Refunded --> [*]
```

| Transition | Trigger | Checks | Side effects, in the same transaction |
|---|---|---|---|
| → New | `POST /orders/create` | Customer exists; 1–100 items, no product twice, quantity 1–10 000; every product has a price in the customer's currency; stock is enough unless the product allows selling out of stock; the coupon belongs to the customer and is unused | Stock reserved; coupon marked used; prices, VAT rate, currency and coupon copied into the order; "order created" email queued |
| New → New | `PUT /orders/:id/coupon` | Order is New; within the payment window; no payment in progress | Old coupon returned, new coupon marked used; totals recalculated |
| New → Paid | Payment succeeded (webhook, payment check, API response); `POST /payments` for a zero total | Order is New; charged amount and currency match the payment | "Order confirmed" email with the order details queued |
| New → Canceled | `POST /orders/:id/cancel` | Order is New; within the payment window | Stock released; coupon returned; payment in progress scheduled for cancellation at the provider; "order canceled" email queued |
| New → Expired | Expiry job | Order is New and created at least 10 minutes ago (database time) | Stock released; coupon not returned; payment in progress scheduled for cancellation; "order expired" email queued |
| Paid → Refunded | Customer refund succeeded (webhook or refund check); refund of a zero total order at once | Order is Paid | "Order refunded" email queued |

Forbidden: any transition from Canceled, Expired or Refunded; Paid → Canceled or Expired; New → Refunded. Every request for one of them is rejected, and every asynchronous event that would cause one is ignored or ends in an automatic refund (section 2).

## 2. Payment

One order has at most one payment in progress (enforced by the database). An order can collect several payments: failed or canceled attempts, and a late or duplicate success.

```mermaid
stateDiagram-v2
    [*] --> Pending: POST /orders/:id/payments
    Pending --> Succeeded: provider reports succeeded
    Pending --> Failed: provider reports failed / provider unreachable before the payment was created there
    Pending --> Canceled: customer cancels / order canceled or expired / checkout abandoned
    Succeeded --> [*]
    Failed --> [*]
    Canceled --> [*]
```

A provider status reaches us in three ways, all applied by the same code under the order lock:

- the response of a call (create, cancel);
- a signed webhook, recorded by its event id so a repeated event is applied once;
- the payment check of the worker: 60 seconds after creation and then again until the payment is final.

What a succeeded payment does depends on the order at the moment it is applied:

| Order status | Amount and currency match | Result |
|---|---|---|
| New | yes | Order → Paid |
| New | no | Order stays New; automatic refund `amount_mismatch` |
| Expired | — | Automatic refund `order_expired` |
| Canceled | — | Automatic refund `order_canceled` |
| Paid (another payment paid it) | — | Automatic refund `duplicate_payment` |

```mermaid
sequenceDiagram
    actor C as Customer
    participant F as Frontend
    participant A as API
    participant D as Database
    participant P as Payment provider
    participant W as Worker

    C->>F: Pay with provider
    F->>A: POST /orders/:id/payments
    A->>D: lock order; check New, window, no other payment in progress; insert payment Pending
    Note over A,D: F1 order not New, window over, other provider in progress
    A->>P: create payment (idempotency key = payment id)
    Note over A,P: F2 provider down before the payment exists → payment Failed, 503<br/>F3 response lost → payment stays Pending, the check finds it
    P-->>A: provider payment, checkout URL
    A->>D: lock order; store provider payment id
    A-->>F: checkout URL
    F->>P: redirect to checkout
    C->>P: succeed / fail / cancel / close the tab
    P--)A: webhook payment.succeeded (signed, retried by the provider)
    Note over P,A: F4 bad signature → 400<br/>F5 lost → the check finds the result<br/>F6 repeated, out of order → applied once, final status kept<br/>F7 unknown payment → ignored
    A->>D: lock order; record event; payment Succeeded; order Paid; queue email
    Note over A,D: F8 order expired or canceled meanwhile → automatic refund<br/>F9 amount differs → automatic refund, order stays New
    P-->>C: return to the order page
    F->>A: GET /orders/:id (polls while Pending)
    W->>P: check pending payments; cancel those of canceled or expired orders
```

## 3. Refund

```mermaid
stateDiagram-v2
    [*] --> Pending: customer request / automatic
    Pending --> Succeeded: provider reports succeeded
    Pending --> Failed: provider rejected or reports failed
    Failed --> [*]: customer request (the customer may ask again)
    Failed --> Pending: automatic, a new refund row, at most 3 attempts
    Succeeded --> [*]
```

| Reason | Started by | Checks | On success | On failure |
|---|---|---|---|---|
| `customer_request` | `POST /orders/:id/refunds` | Order is Paid; no refund in progress | Order → Refunded; "order refunded" email | Order stays Paid; the customer can ask again |
| `order_expired`, `order_canceled`, `duplicate_payment`, `amount_mismatch` | A succeeded payment that cannot pay the order (section 2) | — | Order unchanged; "payment refunded" email | Retried as a new refund after 30 seconds, at most 3 attempts; then logged for manual handling |

The API calls the provider at once for a customer refund; the refund check of the worker takes over when the call fails or its response is lost. The worker creates automatic refunds at the provider. A refund result reaches us through the call response, a signed webhook or the refund check, like a payment.

## 4. Messages

```mermaid
stateDiagram-v2
    [*] --> Pending: queued with the state change
    Pending --> Sent: provider accepted
    Pending --> Pending: temporary failure, retry after 1, then 2 minutes
    Pending --> Failed: permanent failure / 3 attempts used
    Failed --> Pending: customer sends again (attempts reset)
    Sent --> [*]
```

| Message | Queued by | Idempotency key |
|---|---|---|
| Order created, with items and totals | Order creation | `order:{id}:created` |
| Order confirmed, with items and totals | Order → Paid | `order:{id}:paid` |
| Order canceled | Order → Canceled | `order:{id}:canceled` |
| Order expired | Order → Expired | `order:{id}:expired` |
| Order refunded | Order → Refunded | `order:{id}:refunded` |
| Payment refunded | Automatic refund succeeded | `payment:{id}:refunded` |
| Statement, with items, totals and payments | `POST /orders/:id/statement`, any status | `order:{id}:statement:{random}` |

A message is queued in the transaction of the state change, so a rolled back change sends nothing and a committed one cannot lose its message. Sending never changes an order or a payment.

## 5. Concurrency points

Every change of an order, its payments and its refunds runs under the order row lock; the jobs skip locked rows.

| Race | Expected outcome |
|---|---|
| Two orders take the last unit of a product | One succeeds, the other gets `INSUFFICIENT_STOCK` |
| Two orders use the same coupon | One succeeds, the other gets `COUPON_ALREADY_USED` |
| Payment success and expiry at the 10-minute boundary | Either Paid, or Expired with an automatic refund; never both, never a lost payment |
| Payment success and customer cancel | Either Paid (cancel rejected), or Canceled with an automatic refund |
| Two clicks on Pay | One payment; the second request returns it |
| Pay with A while a payment with B is in progress | Rejected, `payment_in_progress` |
| Webhook and payment check for the same payment | Applied once |
| Two worker replicas | Every order expired once, every payment and refund checked by one replica, every message sent once |
| Refund requested twice | One refund; the second request gets `REFUND_IN_PROGRESS` |

## 6. Gaps found while drawing

- Fixed: coupon change and cancel did not check the payment window on the backend, only the frontend hid them when the countdown ended. Between the end of the window and the next expiry run the customer could still change the coupon or cancel the order through the API, and a cancel there returned the coupon, while an expiry does not. Both now reject the request with `payment_window_closed`, as creating a payment does.
