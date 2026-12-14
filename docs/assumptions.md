# Assumptions

All items below are working assumptions. Status: pending customer confirmation unless stated otherwise.

They describe business rules and requirements, not implementation. Names, numbers and code given as examples are not contracts.

## Prices and VAT

- Prices are stored in minor units, excluding VAT (assessment section 6.2).
- VAT is applied by delivery country: GB — 20%, IE — 23%.
- The VAT rate is an integer percentage. A fractional rate would need a data type change.
- VAT rates are stored with the moment they take effect. A change in the law is added in advance as a new rate; the order takes the rate in effect at its creation (database time) and keeps it in its snapshot.
- Order currency and delivery country come from the customer record. The client cannot supply either.
- A product without a price in the customer's currency is hidden from the catalogue for that customer.
- Catalogue prices are shown including VAT of the delivery country, as consumer prices (UK Price Marking Order 2004, Irish Consumer Protection Act 2007; not verified against the official texts). The price excluding VAT is returned as well.
- A guest browses the catalogue without logging in. The frontend picks the guest's delivery country (by default from the browser time zone, as a stand-in for geolocation) and lets the guest change it; a guest may also choose one currency, otherwise all prices of a product are shown. Real geolocation (for example a country header from the CDN) is for production. Products without a price in the chosen currency are hidden, as for a customer. A guest has to log in before adding a product to the cart; currency conversion for guests is a possible later change.
- A logged-in customer sees the catalogue in their own currency with the VAT of their own delivery country; the request cannot override either.
- The catalogue lists first the products priced in the main currency, then the rest, each group by name. The main currency is the customer's currency, the guest's chosen currency, or, when a guest shows all currencies, the official currency of the delivery country (GBP for GB, EUR for IE); a product's prices list it first as well.
- A product is shown as available when it is in stock or selling out of stock is allowed. Products that cannot be ordered are still listed, marked as unavailable.
- The quantity available for purchase is the stock (never below zero) and is shown only when `allowSellingWhenOutOfStock = false`. The product page shows it and does not let the customer add more than the stock minus what is already in the basket; the basket shows it on every line and marks a line that asks for more. When selling out of stock is allowed, there is no limit and no quantity is shown. The catalogue list does not show it.
- Catalogue search splits the query into words; every word must occur in the product name, in any order, case ignored. Search applies within the selected categories.
- No currency conversion.
- Amounts (discounts and VAT) are rounded to the nearest whole minor unit, half up. Banker's rounding was considered and rejected: UK and Irish VAT rules reportedly require standard half-up rounding (not verified against the official texts, for example HMRC VAT Notice 700, section 17).
- VAT is computed for each order line on the line amount after discount, with the single rate of the delivery country, and rounded per line. Order totals are the sums of the lines, so the lines shown to the customer always add up to the total. All products are subject to the standard rate (section 7.1). UK and Irish rules allow VAT per line or on the invoice total (not verified against the official texts). Considered alternative: VAT once on the order total; rejected because line amounts including VAT would then not add up to the total.

## Coupons

- One coupon per order.
- Coupons are single-use and do not expire by date. The source data has no expiry date or usage limit. The `expired` flag is read as "already used", not as time-based expiry.
- Considered alternative: a coupon code exists in a single copy, and once one customer uses it, nobody else can. Until the customer answers, coupons of different customers are treated as independent: each customer has their own copy of a code.
- A coupon is returned to the customer when its order is canceled before payment. It is not returned in other cases (expiry, refund), pending customer confirmation.
- Every product has a category. A product without a category in the source data gets an explicit `other` category, so that coupon behaviour is unambiguous. Asked the customer; no answer yet.
- Categories are an open list owned by the products team: a new category can appear at any time without a change on our side. Orders treat a category as a plain string; order items and orders store it as text, so a longer category name does not break order creation.
- A coupon with `category: null` applies to all products. The alternative (only products without a category) is not confirmed.
- The discount is applied before VAT.
- The discount is computed for each order line separately, because an order can contain items outside the coupon's category. Alternative: one discount on the sum of all matching lines. The choice belongs to the business; per line is an assumption.
- A category coupon can be applied to an order without matching items. The discount is then zero, and the coupon is still consumed. This case is known; the system is intentionally kept free of optional rules for it.
- An order whose total is zero after the discount (100% coupon) is paid when the customer presses pay, without a payment at the provider and without a payment record; the confirmation message is sent as usual. The zero total is checked at that moment, so a coupon applied after the order was created counts. Its refund moves the order to refunded at once, without the provider and without a refund record.
- The coupon is applied manually: the customer picks one of their unused coupons in the basket. A coupon that was used meanwhile is reported, and the order cannot be placed with it.

## Orders

- An order keeps a snapshot of the data at the time of ordering: coupon terms and, for each item, name, category and price. Order views and amounts are computed from the snapshot, not from current customer, product or coupon data.
- Order amounts are not stored; they are computed from the snapshot on every read. A change of the calculation rules therefore changes the amounts of existing orders, including paid ones. Acceptable before launch; in production it needs stored amounts or a version of the calculation rules in the snapshot.
- The cart lives in the browser until the customer creates the order. An order preview prices the cart like an order created now (current prices, current VAT rate of the customer's country, the coupon if given) without creating an order, reserving stock or using the coupon. Items that cannot be ordered now (product gone, no price in the customer's currency, not enough stock) are listed separately and left out of the totals, so the customer sees which line to fix. An unknown or used coupon is an error, as on creation. The preview is informative: creation checks stock, prices and the coupon again, and its result wins.
- The snapshot does not include customer contact data. Messages and statements go to the customer's current email. Risk: the flow for a deleted customer (their orders, refunds of paid orders) is not designed yet.
- An order has two identifiers. The id (UUID) is used in URLs and the API. The number is a database identity starting at 100000001, unique and never reused. It is shown to customers as `xxx_xxx_xxx`. Emails show the number in the subject and the first line, and the id separately in the body. A gap in numbers (a rolled-back creation) is acceptable.
- An unpaid order expires 10 minutes after creation, measured by database time. Acceptable delay of the expiry: up to 30 seconds.
- The "payment status" that becomes "expired" (section 7.2) is the order status `Expired`. The order status carries the payment outcome of the order (awaiting payment, paid, expired, refunded); each payment attempt has its own status, and the attempt open at expiry is canceled at the provider.
- The expiry job checks every 10 seconds and expires up to 100 orders per check in each replica. Several replicas take different orders.
- Any API request that reads or changes an order past its 10 minutes expires it first, with the same effects as the job: the order details, the list, the status counts and the unpaid count expire the customer's due orders; creating a payment, changing the coupon and canceling expire the order and answer as for an expired order. A customer sees the expiry at once even when the worker is late or down. The job still expires orders nobody looks at.
- An expired order cannot become paid. On expiry, the open payment is canceled at the provider. A payment that still succeeds after expiry is refunded automatically and the customer is notified.
- Items of an order cannot be changed after creation; the brief does not ask for it. To change them, the customer cancels the order (its coupon is returned) and creates a new one.
- The coupon of a new order can be applied, replaced or removed until it is paid, canceled or expired. A replaced or removed coupon is returned to the customer. The frontend offers this on the order page: the customer picks another of their unused coupons or no coupon.
- The coupon of a new order cannot be changed while a payment is in progress, because the amount sent to the provider would no longer match the order. The customer cancels the payment first.
- A change does not extend the expiry time: it is still counted from creation.
- No message is sent on a change, because the status does not change.
- An order has at most 100 lines and at most 10,000 units per line. These limits are our own; they protect against overflow and abuse.
- Partial refunds are not implemented.
- Risk, accepted: a repeated create request (double click, retry after a timeout) creates a duplicate order. It holds its stock until it expires after 10 minutes and counts as abandoned. Money cannot be charged twice (ADR 0007).
- The amount and currency the provider reports for a payment are compared with the ones we sent, on every path (webhook, reconciliation, API). A payment that succeeds with a different amount does not pay the order: it is refunded automatically, its record takes the charged amount, and an error is logged. The order stays new; the customer can pay again or it expires. Typical e-commerce systems put such an order on hold for manual review instead; an on-hold status is not implemented and is needed in production. Our backend computes the amount and creates the payment, so a mismatch means a bug on our side or the provider's, not a fee: provider fees are reported separately and do not change the charged amount.
- Refunds are not compared: a refund is always full and carries no amount at the provider.
- An order with a payment in progress can be canceled. The order is canceled at once and the payment is canceled at the provider asynchronously. If the payment still succeeds, it is refunded automatically, as after expiry.

## Stock

- Stock is reserved when the order is created: the quantity available for sale decreases at once.
- The reservation is returned when the order expires or is canceled, at most once per order. Payment does not change stock.
- Stock is not returned to inventory on refund.
- `allowSellingWhenOutOfStock = true` allows stock to go negative.
- Other modules sharing the database (customers, products) change stock safely under concurrency: atomic conditional updates, never read-then-write. Orders cannot enforce this; if it does not hold, stock can become inconsistent (ADR 0003).

## Payments

- Payment goes through a mock of an external payment provider. The provider is the source of truth for the result (ADR 0004).
- The mock payment provider keeps its state in memory only. After it restarts, it no longer knows the payments created before, and reconciliation logs `No such payment` as an error for each of them every minute. This is intended: a provider that cannot find our payment is a critical error and is not handled automatically. To start clean, restart the mock together with a fresh database.
- An order can have several payments over time, but at most one payment in progress.
- Order details list the names of the payment providers the customer can use now, taken from configuration (a provider is not checked before it is offered): none when the order cannot be paid, only the provider of the payment in progress if there is one, only `free` when the total is zero. `free` is accepted only for a zero total; for a zero total any provider is ignored.
- A repeated request to start a payment returns the payment in progress. A request for another provider while a payment is in progress is rejected (`ORDER_NOT_PAYABLE`, reason `payment_in_progress`); the customer cancels the payment first.
- An order is paid by one payment. Any other payment that the provider still confirms is refunded automatically.
- A success that arrives after the 10 minutes of the order is refunded automatically (`order_expired`), even if the expiry job has not expired the order yet: applying the result expires it first.
- A failed automatic refund is retried up to 3 attempts in total, then logged as an error for manual handling. Risk: until someone acts on that error, the customer's money is not returned.
- A customer can request a refund of a paid order. The order stays paid until the provider confirms the refund, then becomes refunded and the customer is notified. A second request while a refund is in progress is rejected (`REFUND_IN_PROGRESS`).
- A failed customer refund is not retried automatically: the order stays paid and the customer can request a new refund.
- If the provider cannot be reached when a refund is requested, the refund stays in progress and the worker sends it later with the same idempotency key. A refund the provider rejects is marked failed.
- A customer is notified when an automatic refund succeeds. A failed attempt is not reported to the customer.
- Worker replicas take a payment or refund for a provider call by moving its next attempt time forward (a lease of 60 seconds) under the order lock, so two replicas do not call the provider for it at once. The lease is also the interval between checks.
- A payment in progress is first checked at the provider 60 seconds after it was created, in case its webhook is lost. A payment of a canceled or expired order is canceled at the provider at the next run of the worker.
- If the provider cannot be reached when a payment is started, the request fails with `PAYMENT_PROVIDER_UNAVAILABLE` and the payment, which never reached the provider, is marked failed (`provider_unavailable`) at once; the customer can retry or choose another provider.
- If the provider cannot be reached when a payment without a provider payment id is checked, the payment is marked failed (`provider_unavailable`) and the customer can start a new one. The customer never received a checkout link for it, so it cannot be paid. A payment with a provider payment id is checked again later.

## Notifications

- Notifications go through an independent messages module (ADR 0006).
- A message is sent on every order status change, not only after payment.
- Delivery is at least once; duplicates are acceptable.
- Messages are sent asynchronously and do not affect payment or order status.
- Temporary delivery failures are retried by the messages module: 3 attempts in total, the next one after 1 minute, then after 2 minutes. After the last attempt, or at once on a permanent failure, the message is marked as failed.
- The worker checks the queue every 30 seconds and takes due messages in batches of 10, the next batch at once while batches come back full. Several worker replicas take different messages.
- A batch is taken with a lease (2 minutes, longer than 10 sends at the provider timeout) in a short transaction; the messages are sent outside any transaction, and each result is stored only if the message was not taken again meanwhile. A worker that stops after a send and before storing its result leaves the message to be sent again after the lease, with the same idempotency key.
- An attempt is counted when the message is taken, not when the provider answers. A message whose attempts all ended without a stored result (the worker stopped every time) is marked failed with an internal reason instead of being taken forever.
- Risk, not handled yet: one replica sends messages one by one, so its throughput is bounded by the provider latency. In production messages can arrive faster, and the queue then grows without anyone noticing. Needed: an alert when the queue lags (for example the age of the oldest due message), and more replicas or parallel sends to catch up.
- The order page lists the messages about the order that failed after all retries and offers to send them again. The reason is shown in customer terms: the address was rejected (check it or contact support), the email service was unavailable, or an error on our side. With several reasons the page shows the most actionable one, in this order. Statements are not listed: the customer can request a new one.
- Sending again is allowed for any reason, including a rejected address: the customer cannot change their email in the app (no authentication), and the provider may accept the address later. The messages are sent with the content they had when they were requested, so an "order created" email can arrive after the order is paid.
- Risk, accepted: sending again has no limit, like statements. Each resend costs at most three attempts. With real authentication, add a rate limit per customer.
- A statement can be requested in any order status. It is a fallback when a message could not be delivered; message failures do not block the order flow.
- The "order created", "order confirmed" and statement messages carry the full order: items with prices, discount, VAT and totals. The statement also lists the payments and their refunds.
- Risk, accepted: every statement request queues a new message; there is no limit. Without authentication a client that knows a customer's email can fill that customer's mailbox with statements. The recipient is always the order owner, so no data leaks to anyone else. With real authentication, add a rate limit per customer.
- Email sending is simulated.

## Security

- Authentication is not implemented (out of scope).
- Orders are identified by email. This is a known limitation and is not acceptable in production.
- The email is passed in the `X-Customer-Email` header and compared case-insensitively. An order of another customer is reported as not found.
- Login is a lookup of the customer by email, without a password. A development-only endpoint lists all customers for the login screen, so that reviewers do not have to look into the database; it is enabled by a flag and must stay off in production.

## API errors

- Health has two checks. Liveness (`/api/health/live`) does not depend on anything: a restart does not fix a database outage, so it must not make the orchestrator restart the API. Readiness (`/api/health/ready`) pings the database and answers 503 (`SERVICE_NOT_READY`) when it is down, so the instance is taken out of the load balancer. The worker serves no HTTP; in production it needs its own liveness check (for example a heartbeat).
- The API serves the frontend directly and also plays the role of its backend for frontend: some responses are shaped for its screens (catalogue prices including VAT, the providers a payment can be created with). Accepted decision; a separate backend for frontend is not planned.
- Every error has the same shape: a stable code, a message and optional details. The codes are shared with the frontend (`packages/shared`), which shows its own text per code.

## Data model

- Customer and product data live in a database shared with their modules (ADR 0003).
- Provided structures are changed as little as possible. Every difference is listed in ADR 0005.
- `completedOrdersCount` and `abandonedOrdersCount` are not stored. They are computed from orders: the API returns the number of the customer's orders in every status, and the orders page shows it. Completed means paid (a refunded order was completed before its refund); abandoned means expired or canceled.
- Customer email is unique. Customers are looked up by email (section 7.1).
- Coupons belong to a customer, as in the source data.
- A product may have no price in either currency. It is hidden from all customers, pending customer confirmation.

## Frontend

- Products in the source data have no images. Every product card shows the same "image not found" placeholder, and the home banner is a static placeholder. Visuals matter for the business; in a real project product images (an image list on the product, managed by the products team, served from a CDN) would be proposed as part of the catalogue.
- A guest's delivery country and currency are chosen in the header with two separate controls and kept in the browser between visits.
- The session is the customer's email kept in the browser (no password, no token; authentication is out of scope). Every API request carries it in `X-Customer-Email`. A guest sees only the shop: no basket and orders links, no tab bar on phones; opening a customer page sends a guest to the shop. Prices of a signed-in customer come from their record, so their country and currency are shown as read-only tags instead of the region controls.
- The interface is designed for screens at least 440 px wide. On a narrower phone the page is scaled down to fit (the viewport is set to 440 px); a narrower desktop window scrolls horizontally.
- The catalogue loads more products as the customer scrolls instead of showing numbered pages. Only the rows near the screen are rendered; the products already loaded stay in memory until the search or filters change. Search and filters are kept in the URL; the scroll position in a long list is not.
- The basket is kept in the browser, separately for every customer email, so test customers do not share one basket. A line holds the product, its name (to label a line the API no longer knows) and the quantity (1 to 99); prices and stock are not checked when a product is added, only by the order preview and on creation. The basket page prices the lines with the order preview; a line that cannot be ordered stays in the list with the reason, and the order cannot be placed until it is removed or changed. The chosen coupon is kept with the basket of that customer, so it survives leaving the page. After the order is created the basket and its coupon are emptied. The header and the tab bar show the number of units in the basket; the orders list reminds of a non-empty basket.
- The orders page lists orders one per row, on phones and on desktop, so their order reads top to bottom: orders awaiting payment first, then the history, newest first in each group. Above the list it shows the number of orders in every status, zero included.
- After the order is created the customer lands on its page. A new order shows a countdown to its expiry, the pay buttons of the providers the API offers, cancel payment while one is in progress, and cancel order; a paid order offers a full refund. Cancel and refund ask for confirmation. The orders link shows the number of orders awaiting payment; it polls a light count endpoint every 30 seconds while the number is above zero. The page asks the API again every 2 seconds while a payment or a refund is in progress and every 10 seconds while the order awaits payment, so a webhook result or the expiry shows up without a reload. When the countdown ends, the page hides the pay buttons and cancel order at once and asks the API every 2 seconds until the API reports the order expired. After the provider's checkout the customer returns to the order page; the result shown there comes from our API, never from the return URL. A customer who leaves the checkout with the browser's Back button gets the order page with its actions enabled and the order read again, also when the browser restores the page from its cache. A product page opened from the catalogue returns to the same place in the list.
