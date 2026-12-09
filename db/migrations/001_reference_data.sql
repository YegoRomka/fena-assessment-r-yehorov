-- Reference data from the assessment: customers, products, coupons.
-- Owned by the customer and product modules. Kept as close to the provided structures as possible.

CREATE TABLE customers (
  id               TEXT         PRIMARY KEY,
  name             TEXT         NOT NULL,
  email            VARCHAR(255) NOT NULL UNIQUE,
  delivery_country VARCHAR(10)  NOT NULL, -- "GB" | "IE"
  order_currency   VARCHAR(10)  NOT NULL  -- "GBP" | "EUR"
);

CREATE TABLE coupons (
  customer_id         TEXT     NOT NULL REFERENCES customers(id),
  code                CHAR(10) NOT NULL,
  expired             BOOLEAN  NOT NULL DEFAULT false,
  discount_percentage INT      NOT NULL,
  category            VARCHAR(20), -- "furniture" | "electronics" | "other" | NULL means "all products"

  PRIMARY KEY (customer_id, code)
);

CREATE TABLE products (
  id                              TEXT        PRIMARY KEY,
  name                            TEXT        NOT NULL,
  short_description               TEXT        NOT NULL,
  in_stock                        INT         NOT NULL,
  allow_selling_when_out_of_stock BOOLEAN     NOT NULL,
  category                        VARCHAR(20) NOT NULL, -- "furniture" | "electronics" | "other"
  gbp_minor                       INT,
  eur_minor                       INT
);
