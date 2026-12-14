# Architecture

How the parts of the system interact, what each is responsible for, where the module boundaries are, and how the monolith can be split into services. Order, payment, refund and message states: [order-flow.md](order-flow.md). Production deployment: [README](../README.md#architecture).

## 1. Processes

```mermaid
flowchart LR
  B["Browser"]
  F["Frontend<br/>React SPA"]
  A["API<br/>NestJS, N instances"]
  W["Worker<br/>NestJS, jobs by WORKER_JOBS"]
  D[("PostgreSQL")]
  P["Payment provider<br/>mock_a, mock_b"]
  M["Mail provider<br/>mock"]

  B --> F
  F -->|"/api, X-Customer-Email"| A
  B -->|"checkout page"| P
  P -->|"return to the order page"| B
  A -->|"create, get, cancel payment; create refund"| P
  P -->|"signed webhooks, retried"| A
  W -->|"check payments and refunds, cancel, automatic refunds"| P
  W -->|"send queued messages"| M
  A --> D
  W --> D
```

| Process | Responsible for | Status |
|---|---|---|
| Frontend | Catalogue, basket, orders, order page with its actions; polls the API while a payment, a refund or an expiry is due | Implemented |
| API | Every customer request; payment webhooks; calls the payment provider within the customer's request (start, cancel, refund) | Implemented |
| Worker | Everything that must not depend on a request: order expiry, payment and refund checks, automatic refunds, sending messages | Implemented |
| PostgreSQL | All state, the message queue, row locks that serialize work on one order | Implemented |
| Payment provider | Payments, refunds, checkout page, webhooks | Simulated; a real provider replaces it behind `PaymentProvider` |
| Mail provider | Accepts messages, idempotent by key | Simulated; a real provider replaces it behind `MailProvider` |

The API and the worker are built from one codebase and deployed separately. They never call each other: they share only the database. No message broker is needed: the provider's webhook retries and the database queue give at-least-once delivery (ADR 0004, ADR 0006).

## 2. Modules and boundaries

```mermaid
flowchart TB
  subgraph existing["Owned by other teams (ADR 0003)"]
    CU["customers<br/>customers"]
    CO["coupons<br/>coupons"]
    PR["products<br/>products (read)"]
    ST["stock<br/>products.in_stock (write)"]
  end

  subgraph ours["Orders application"]
    OR["orders<br/>orders, order_items<br/>+ expiry, order messages"]
    PA["payments<br/>payments, refunds,<br/>payment_provider_events<br/>+ events, refunds"]
    ME["messages<br/>messages"]
  end

  OR -->|"reserve, release"| ST
  OR -->|"redeem, release"| CO
  OR -->|"request message"| ME
  OR -->|"provider names"| PA
  PA -->|"lockOrder, markOrderPaid, markOrderRefunded,<br/>expireOrderIfDue, payment refunded message"| OR
  OR -->|"payment views, pending payment"| PA
```

| Module | Owns | Others use it through |
|---|---|---|
| `customers` | `customers` | The pipe that resolves `X-Customer-Email` to a customer |
| `coupons` | `coupons` | `redeemCoupon`, `releaseCoupon`, `getUnusedCoupon`: conditional updates in the caller's transaction |
| `products` | catalogue reads of `products` | Its own API only |
| `stock` | writes of `products.in_stock` | `reserveStock`, `releaseReservedStock`, `checkStockReservation` |
| `orders` | `orders`, `order_items`; the 10-minute rule (`OrderExpiryService`); the order lock (`lockOrder`) | `OrderPaymentsService`: the only operations that change an order on behalf of payments |
| `payments` | `payments`, `refunds`, `payment_provider_events`; provider adapters | `PaymentProviderRegistry` |
| `messages` | `messages` | `requestMessage` in the caller's transaction; lookup by idempotency key |

VAT rates are reference data read by orders and the catalogue through one helper.

Rules at the boundaries:

- **One transaction per state change.** Order creation, stock reservation, coupon redemption and the "order created" message commit together or not at all. The same holds for paid, canceled, expired and refunded.
- **One lock per order.** Every change of an order, its payments and its refunds starts with the order row lock (`lockOrder`). This is what makes a webhook, a payment check, an expiry and a customer click on the same order safe against each other.
- **Messages know nothing about orders.** Orders renders the content and builds a deterministic key (`order:{id}:paid`); it finds failed messages by these keys.

Where the boundary between orders and payments is not clean yet, and what this costs when splitting:

- Payments calls into orders: the lock, `markOrderPaid`, `markOrderRefunded`, `expireOrderIfDue`. It also reads the order status and total.
- Orders reads payment and refund rows for order details and for "is a payment in progress", and asks payments for provider names.
- The views of a payment and a refund are defined in `orders.dto.ts` and used by both.

Inside one database this is a deliberate shortcut: one transaction and one lock cover both. In separate services every arrow above becomes a call or an event (section 5).

## 3. Data flow of one order

```mermaid
sequenceDiagram
  actor C as Customer
  participant A as API
  participant D as PostgreSQL
  participant P as Payment provider
  participant W as Worker
  participant M as Mail provider

  C->>A: create order
  A->>D: one transaction: reserve stock, redeem coupon, insert order, queue "order created"
  C->>A: pay
  A->>D: lock order, insert payment Pending, commit
  A->>P: create payment (idempotency key = payment id)
  P-->>A: checkout URL
  C->>P: pays on the checkout page
  P--)A: webhook payment succeeded
  A->>D: lock order, record event, payment Succeeded, order Paid, queue "order confirmed"
  W->>D: take due messages (SKIP LOCKED)
  W->>M: send (idempotency key = message id)
  W->>D: mark sent, or schedule a retry
  W->>P: payment still Pending: read its status (lost webhook)
```

Payment completion never waits for email: the message is a row in the same transaction, sent later by the worker. A failed send changes only the message.

## 4. Worker

```mermaid
flowchart LR
  subgraph W["Worker replicas"]
    E["order-expiry"]
    PR["payment-reconciliation"]
    RR["refund-reconciliation"]
    MS["messages"]
  end
  D[("PostgreSQL")]
  P["Payment provider"]
  M["Mail provider"]

  E -->|"expire, release stock, queue message"| D
  PR -->|"lease"| D
  PR -->|"get status / cancel"| P
  RR -->|"lease"| D
  RR -->|"create refund / get status"| P
  MS -->|"lease"| D
  MS -->|"send"| M
```

Polling intervals, batch sizes, leases and retry delays are constants in the code, chosen so that the behaviour is easy to observe and test locally. In production they come from configuration, are tuned per job without a release, and react to monitoring: queue lag, provider latency and error rates drive the batch size, the polling rate and the number of replicas (autoscaling on queue depth).

- Each job is selected by `WORKER_JOBS` and can run as its own deployment with its own number of replicas.
- Replicas take different rows: expiry with `FOR UPDATE SKIP LOCKED` in its transaction; payment and refund checks and messages with a lease (the next attempt time moved forward, taken with `SKIP LOCKED` in a short transaction), so their provider calls run outside any database lock.
- A crashed replica leaves no work behind: an expiry rolls back, a lease runs out and the row is taken again; a message already accepted by the provider is not duplicated, because it is sent again with the same idempotency key.
- Expiry does not depend on the worker alone: any request that touches an order past its 10 minutes expires it first.

## 5. Splitting into services

The monolith is split only when a part needs its own scaling, release cycle or team. The worker jobs already scale separately without that. If a split is needed, the order of extraction follows the coupling, from the loosest:

```mermaid
flowchart LR
  subgraph O["Orders service"]
    OA["API + expiry"]
    OD[("orders DB<br/>+ outbox")]
  end
  subgraph PS["Payments service"]
    PA["API + webhooks + checks"]
    PD[("payments DB<br/>+ outbox")]
  end
  subgraph N["Notifications service"]
    NA["API + sender"]
    ND[("messages DB")]
  end
  subgraph CAT["Catalogue and customers (other teams)"]
    CA["stock, coupons, customers API"]
  end
  BR{{"Message broker"}}

  OA -->|"reserve stock, redeem coupon (saga)"| CA
  OD -->|"order created, paid, canceled, expired"| BR
  PD -->|"payment succeeded, refund succeeded"| BR
  BR --> OA
  BR --> PA
  BR --> NA
  OA -->|"start payment: order id, amount, currency"| PA
```

| Step | What moves | What changes |
|---|---|---|
| 1. Notifications | `messages` and the mail sender | The message is no longer in the caller's transaction. Orders and payments write events to their own outbox; the service builds or receives the content and keeps its idempotency by key (ADR 0006). |
| 2. Payments | `payments`, `refunds`, provider events, webhooks, checks | Payments publishes "payment succeeded" and "refund succeeded" through its outbox; orders consumes them with the same idempotent `markOrderPaid` and `markOrderRefunded`. Orders publishes "order canceled or expired"; payments cancels the open payment. The shared order lock disappears: an order can expire between the payment and the event, which the automatic refund already covers (ADR 0004). Orders keeps its own copy of "payment in progress" for the coupon rule, or asks payments. |
| 3. Catalogue, stock, coupons | Already owned by other teams; only the access changes | Order creation stops being one transaction: a saga with compensations (release stock, restore coupon), the order id as the idempotency key of every call, reservation timeouts on the stock side (ADR 0003). |

What each service then needs: its own database, an outbox and a consumer with deduplication by event id, and its own health checks and alerts. The rules that are already idempotent (`markOrderPaid`, `markOrderRefunded`, provider calls with idempotency keys, message keys) carry over unchanged; the work is in the transport and in the cases that a shared transaction covers today.
