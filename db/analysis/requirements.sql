-- Data requirements R1–R38 and the minimal SQL that serves each of them on the current schema.
-- Findings are in db/analysis/findings.md.
--
-- Run on a fresh database with migrations and seed, in order:
--   psql -f db/migrations/001_reference_data.sql ... -f seed/001_reference_data.sql -f db/analysis/requirements.sql

\set email 'alice@example.com'

\echo R1, R2: catalogue for a customer: price in their currency, availability; no price means hidden
SELECT p.id, p.name, p.short_description, p.category,
       CASE c.order_currency WHEN 'GBP' THEN p.gbp_minor WHEN 'EUR' THEN p.eur_minor END AS price,
       CASE WHEN p.in_stock > 0 THEN 'in stock'
            WHEN p.allow_selling_when_out_of_stock THEN 'available to order'
            ELSE 'out of stock' END AS availability
  FROM products p, customers c
 WHERE c.email = :'email'
   AND CASE c.order_currency WHEN 'GBP' THEN p.gbp_minor WHEN 'EUR' THEN p.eur_minor END IS NOT NULL;

\echo R3: customer by email, with country and currency
SELECT id, delivery_country, order_currency FROM customers WHERE email = :'email';

\echo R7: VAT rate in effect now for the delivery country
SELECT rate_percentage FROM vat_rates
 WHERE country = 'GB' AND valid_from <= now()
 ORDER BY valid_from DESC LIMIT 1;

BEGIN;

\echo R7: order with the snapshot of country, currency and VAT rate (R4 dropped, ADR 0007)
INSERT INTO orders (customer_id, status, delivery_country, currency, vat_rate_percentage)
VALUES ('C001', 1, 'GB', 'GBP', 20)
RETURNING id AS order_id \gset

\echo R5: reserve stock; a missing row in RETURNING means no product, no price or not enough stock
UPDATE products SET in_stock = in_stock - 2
 WHERE id = 'P001' AND gbp_minor IS NOT NULL AND (in_stock >= 2 OR allow_selling_when_out_of_stock)
RETURNING id, name, category, gbp_minor AS price;
UPDATE products SET in_stock = in_stock - 1
 WHERE id = 'P003' AND gbp_minor IS NOT NULL AND (in_stock >= 1 OR allow_selling_when_out_of_stock)
RETURNING id, name, category, gbp_minor AS price;

\echo R7: item snapshot
INSERT INTO order_items (order_id, product_id, name, category, quantity, price) VALUES
  (:'order_id', 'P001', 'Oak Dining Table', 'furniture', 2, 45000),
  (:'order_id', 'P003', 'Notebook A5',      'other',     1, 399);

\echo R6: redeem the coupon; no row means unknown, foreign or used
UPDATE coupons SET expired = true
 WHERE customer_id = 'C001' AND code = 'FURNITUR20' AND NOT expired
RETURNING discount_percentage, category;

\echo R7: coupon snapshot
UPDATE orders SET coupon_code = 'FURNITUR20', coupon_category = 'furniture', coupon_discount_percentage = 20
 WHERE id = :'order_id';

\echo R10: message "order created" to the current email
INSERT INTO messages (idempotency_key, recipient, subject, body, status)
SELECT 'order:' || :'order_id' || ':created', c.email, 'Order created', '<p>...</p>', 1
  FROM customers c WHERE c.id = 'C001'
ON CONFLICT (idempotency_key) DO NOTHING;

COMMIT;

\echo R8: amounts from the snapshot: per-line discount, VAT once on the total
SELECT sum(line) AS subtotal, sum(discount) AS discount, sum(line) - sum(discount) AS net,
       round((sum(line) - sum(discount)) * max(vat_rate_percentage) / 100.0) AS vat,
       sum(line) - sum(discount) + round((sum(line) - sum(discount)) * max(vat_rate_percentage) / 100.0) AS total
  FROM (
    SELECT i.price * i.quantity AS line,
           CASE WHEN o.coupon_code IS NOT NULL AND (o.coupon_category IS NULL OR o.coupon_category = i.category)
                THEN round(i.price * i.quantity * o.coupon_discount_percentage / 100.0) ELSE 0 END AS discount,
           o.vat_rate_percentage
      FROM orders o JOIN order_items i ON i.order_id = o.id
     WHERE o.id = :'order_id'
  ) lines;

\echo R9: a zero-total order is paid at once (same transaction as creation)
-- UPDATE orders SET status = 2 WHERE id = :'order_id';

\echo R11: orders of a customer with status and date (no total in the list for now)
SELECT o.id, s.name AS status, o.created_at
  FROM orders o
  JOIN customers c ON c.id = o.customer_id
  JOIN order_status s ON s.id = o.status
 WHERE c.email = :'email'
 ORDER BY o.created_at DESC;

\echo R12, R16: order details and statement: items and snapshot (amounts as in R8)
SELECT o.id, s.name AS status, o.currency, o.delivery_country, o.vat_rate_percentage,
       o.coupon_code, o.coupon_category, o.coupon_discount_percentage,
       i.product_id, i.name, i.category, i.quantity, i.price
  FROM orders o
  JOIN order_status s ON s.id = o.status
  JOIN order_items i ON i.order_id = o.id
 WHERE o.id = :'order_id';

\echo R19: start a payment: the order must be new; the payment is recorded before the provider call
SELECT status FROM orders WHERE id = :'order_id';
INSERT INTO payments (id, order_id, provider, status, amount_minor, currency)
VALUES (gen_random_uuid(), :'order_id', 'mock_a', 1, 86352, 'GBP')
ON CONFLICT (order_id) WHERE status = 1 DO NOTHING
RETURNING id AS payment_id \gset

\echo R21: a repeated "pay" returns the payment in progress
SELECT id FROM payments WHERE order_id = :'order_id' AND status = 1;

\echo R20: payment id at the provider after its answer
UPDATE payments SET provider_payment_id = 'pi_mock_a_001', updated_at = now() WHERE id = :'payment_id';

\echo R22, R23, R24: failure webhook: dedup, find our payment by reference, apply
INSERT INTO payment_provider_events (provider, provider_event_id, payment_id, type, payload)
VALUES ('mock_a', 'evt_001', :'payment_id', 'payment.failed', '{"reference": "..."}')
ON CONFLICT (provider, provider_event_id) DO NOTHING
RETURNING id;
SELECT id, order_id, status FROM payments WHERE id = :'payment_id';
UPDATE payments SET status = 3, failure_reason = 'card declined', updated_at = now()
 WHERE id = :'payment_id' AND status = 1;

\echo R19: second payment at another provider
INSERT INTO payments (id, order_id, provider, status, amount_minor, currency)
VALUES (gen_random_uuid(), :'order_id', 'mock_b', 1, 86352, 'GBP')
RETURNING id AS payment_id \gset
UPDATE payments SET provider_payment_id = 'pi_mock_b_001' WHERE id = :'payment_id';

\echo R25: reconciliation: payments in progress longer than a threshold
SELECT id, provider, provider_payment_id FROM payments
 WHERE status = 1 AND created_at < now() - INTERVAL '0 minutes';

BEGIN;
\echo R22, R23, R24: success webhook: payment succeeded, order paid, message
INSERT INTO payment_provider_events (provider, provider_event_id, payment_id, type, payload)
VALUES ('mock_b', 'evt_002', :'payment_id', 'payment.succeeded', '{"reference": "..."}')
ON CONFLICT (provider, provider_event_id) DO NOTHING
RETURNING id;
UPDATE payments SET status = 2, updated_at = now() WHERE id = :'payment_id' AND status = 1 RETURNING order_id;
UPDATE orders SET status = 2, updated_at = now() WHERE id = :'order_id' AND status = 1;
INSERT INTO messages (idempotency_key, recipient, subject, body, status)
SELECT 'order:' || :'order_id' || ':paid', c.email, 'Order paid', '<p>...</p>', 1
  FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.id = :'order_id'
ON CONFLICT (idempotency_key) DO NOTHING;
COMMIT;

\echo R13: current payment status of the order and failure reason
SELECT s.name AS payment_status, p.failure_reason
  FROM payments p JOIN payment_status s ON s.id = p.status
 WHERE p.order_id = :'order_id'
 ORDER BY p.created_at DESC LIMIT 1;

\echo R14: payment history of the order
SELECT p.provider, s.name AS status, p.amount_minor, p.currency, p.failure_reason, p.created_at
  FROM payments p JOIN payment_status s ON s.id = p.status
 WHERE p.order_id = :'order_id'
 ORDER BY p.created_at;

\echo R15 (deferred, not needed now): messages of the order (key prefix)
SELECT idempotency_key, s.name AS status, last_error
  FROM messages m JOIN message_status s ON s.id = m.status
 WHERE idempotency_key LIKE 'order:' || :'order_id' || ':%';

\echo R17: available actions
SELECT o.id,
       o.status = 1 AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.order_id = o.id AND p.status = 1) AS can_pay,
       o.status = 1 AS can_cancel,
       o.status = 2 AND NOT EXISTS (SELECT 1 FROM refunds r JOIN payments p ON p.id = r.payment_id
                                     WHERE p.order_id = o.id AND r.status IN (1, 2)) AS can_refund
  FROM orders o WHERE o.id = :'order_id';

\echo R31: request a refund: the succeeded payment of the order
SELECT id, provider, provider_payment_id, amount_minor FROM payments WHERE order_id = :'order_id' AND status = 2;
INSERT INTO refunds (id, payment_id, status, reason)
SELECT gen_random_uuid(), id, 1, 'customer_request' FROM payments WHERE order_id = :'order_id' AND status = 2
ON CONFLICT (payment_id) WHERE status IN (1, 2) DO NOTHING
RETURNING id AS refund_id \gset
UPDATE refunds SET provider_refund_id = 're_mock_b_001', updated_at = now() WHERE id = :'refund_id';

BEGIN;
\echo R33: refund webhook: dedup, find refund by reference, order refunded
INSERT INTO payment_provider_events (provider, provider_event_id, payment_id, refund_id, type, payload)
SELECT 'mock_b', 'evt_003', payment_id, id, 'refund.succeeded', '{"reference": "..."}' FROM refunds WHERE id = :'refund_id'
ON CONFLICT (provider, provider_event_id) DO NOTHING
RETURNING id;
UPDATE refunds SET status = 2, updated_at = now() WHERE id = :'refund_id' AND status = 1 RETURNING reason, payment_id;
UPDATE orders SET status = 5, updated_at = now()
 WHERE id = (SELECT p.order_id FROM payments p JOIN refunds r ON r.payment_id = p.id WHERE r.id = :'refund_id') AND status = 2;
COMMIT;

\echo R39: refund reconciliation: refunds in progress longer than a threshold
SELECT r.id, p.provider, r.provider_refund_id
  FROM refunds r JOIN payments p ON p.id = r.payment_id
 WHERE r.status = 1 AND r.created_at < now() - INTERVAL '0 minutes';

\echo R34: a failed refund does not block a new one (partial unique on in progress or succeeded only)
SELECT indexdef FROM pg_indexes WHERE indexname = 'refunds_one_active';

\echo R32: refund of a zero-total order: the order is refunded at once, no provider
-- UPDATE orders SET status = 5 WHERE id = ... AND status = 2;

\echo second order for expiry and cancel
INSERT INTO orders (customer_id, status, delivery_country, currency, vat_rate_percentage, coupon_code, coupon_category, coupon_discount_percentage, created_at)
VALUES ('C002', 1, 'IE', 'EUR', 23, 'ELECTRON25', 'electronics', 25, now() - INTERVAL '11 minutes')
RETURNING id AS order2_id \gset
UPDATE products SET in_stock = in_stock - 1 WHERE id = 'P002';
UPDATE coupons SET expired = true WHERE customer_id = 'C002' AND code = 'ELECTRON25';
INSERT INTO order_items VALUES (:'order2_id', 'P002', 'Laptop 14"', 'electronics', 1, 99999);
INSERT INTO payments (id, order_id, provider, status, amount_minor, currency)
VALUES (gen_random_uuid(), :'order2_id', 'mock_a', 1, 92249, 'EUR') RETURNING id AS payment2_id \gset

BEGIN;
\echo R26: unpaid orders older than 10 minutes by database time, batch, skip locked
SELECT id FROM orders
 WHERE status = 1 AND created_at <= now() - INTERVAL '10 minutes'
 ORDER BY created_at LIMIT 100
   FOR UPDATE SKIP LOCKED;

\echo R27: expire: status, return stock per item
UPDATE orders SET status = 4, updated_at = now() WHERE id = :'order2_id' AND status = 1;
UPDATE products p SET in_stock = p.in_stock + i.quantity
  FROM order_items i WHERE i.order_id = :'order2_id' AND p.id = i.product_id;

\echo R28: cancel would also return the coupon
-- UPDATE coupons SET expired = false WHERE (customer_id, code) = (SELECT customer_id, coupon_code FROM orders WHERE id = ...);
COMMIT;

\echo R29: payments in progress of expired or canceled orders, to cancel at the provider
SELECT p.id, p.provider, p.provider_payment_id
  FROM payments p JOIN orders o ON o.id = p.order_id
 WHERE p.status = 1 AND o.status IN (3, 4);

\echo R30: late success for an expired order: automatic refund with a reason
UPDATE payments SET status = 2, provider_payment_id = 'pi_mock_a_002', updated_at = now() WHERE id = :'payment2_id' AND status = 1;
INSERT INTO refunds (id, payment_id, status, reason)
VALUES (gen_random_uuid(), :'payment2_id', 1, 'order_expired');

\echo R18: completed and abandoned orders of a customer
SELECT c.email,
       count(*) FILTER (WHERE o.status = 2) AS completed,
       count(*) FILTER (WHERE o.status IN (3, 4)) AS abandoned
  FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
 GROUP BY c.email;

\echo R35: queue a message; a repeat with the same key does nothing
INSERT INTO messages (idempotency_key, recipient, subject, body, status)
VALUES ('order:' || :'order_id' || ':paid', 'alice@example.com', 'Order paid', '<p>...</p>', 1)
ON CONFLICT (idempotency_key) DO NOTHING
RETURNING id;

BEGIN;
\echo R36: worker picks due messages, skip locked
SELECT id, recipient, subject, body, attempts FROM messages
 WHERE status = 1 AND next_attempt_at <= now()
 ORDER BY next_attempt_at LIMIT 10
   FOR UPDATE SKIP LOCKED;

\echo R37: send result: sent; temporary error with retry; failed
UPDATE messages SET status = 2, attempts = attempts + 1, sent_at = now()
 WHERE idempotency_key = 'order:' || :'order_id' || ':created';
UPDATE messages SET attempts = attempts + 1, next_attempt_at = now() + INTERVAL '1 minute', last_error = 'timeout'
 WHERE idempotency_key = 'order:' || :'order_id' || ':paid';
COMMIT;

\echo R38: message status by key
SELECT s.name AS status, m.attempts, m.last_error
  FROM messages m JOIN message_status s ON s.id = m.status
 WHERE idempotency_key = 'order:' || :'order_id' || ':paid';
