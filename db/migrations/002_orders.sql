-- Orders and order items.

CREATE TABLE order_status (
  id   SMALLINT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

INSERT INTO order_status (id, name) VALUES
  (1, 'new'),
  (2, 'paid'),
  (3, 'canceled'),
  (4, 'expired'),
  (5, 'refunded');

CREATE TABLE orders (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id      TEXT NOT NULL REFERENCES customers(id),

  status           SMALLINT NOT NULL REFERENCES order_status(id),
  
  delivery_country VARCHAR(10) NOT NULL, -- we need to store this in case the customer changes their country after placing the order
  currency         VARCHAR(10) NOT NULL, -- we need to store this in case the customer changes their currency after placing the order
  
  coupon_code      CHAR(10),
  coupon_category  VARCHAR(20), -- "furniture" | "electronics" | "other" | NULL means "all products"
  coupon_discount_percentage INT, -- we need to store this in case the coupon will changes after placing the order

  vat_rate_percentage INT NOT NULL,

  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
  order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id  TEXT NOT NULL REFERENCES products(id),
  name        TEXT NOT NULL,
  category    VARCHAR(20)  NOT NULL, -- "furniture" | "electronics" | "other"
  quantity    INT NOT NULL,
  price       INT NOT NULL,

  PRIMARY KEY (order_id, product_id)
);

CREATE INDEX orders_due_for_expiry ON orders (created_at) WHERE status = 1;
CREATE INDEX orders_customer       ON orders (customer_id);
