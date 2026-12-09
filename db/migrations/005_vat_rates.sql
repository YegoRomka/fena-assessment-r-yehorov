-- Standard VAT rates by delivery country. A new rate is added in advance as a new row with the moment it takes effect.

CREATE TABLE vat_rates (
  country         VARCHAR(10) NOT NULL,
  rate_percentage INT NOT NULL,
  valid_from      TIMESTAMPTZ NOT NULL,

  PRIMARY KEY (country, valid_from)
);
