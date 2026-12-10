-- Extra catalogue products for browsing the frontend. Loaded by `pnpm db:seed` only; tests do not use them.
-- 150 products P100..P249: three categories, every price list variant, stock levels with and without selling out of stock.

INSERT INTO products (id, name, short_description, in_stock, allow_selling_when_out_of_stock, category, gbp_minor, eur_minor)
SELECT
  'P' || (100 + k),
  adjectives[j % 10 + 1] || ' ' || nouns[c + 1][j / 10 + 1],
  descriptions[c + 1],
  CASE WHEN k % 8 = 5 THEN 0 ELSE (k * 13) % 200 + 1 END,
  k % 16 = 5,
  categories[c + 1],
  CASE WHEN k % 10 = 8 OR k % 25 = 24 THEN NULL ELSE gbp END,
  CASE WHEN k % 10 = 7 OR k % 25 = 24 THEN NULL ELSE gbp * 115 / 10000 * 100 + 99 END
FROM generate_series(0, 149) AS k
CROSS JOIN LATERAL (
  SELECT
    k % 3 AS c,
    k / 3 AS j,
    ((k * 37) % 400 + 5) * 100 - 1 AS gbp
) AS derived
CROSS JOIN (
  SELECT
    ARRAY['furniture', 'electronics', 'other'] AS categories,
    ARRAY['Classic', 'Modern', 'Compact', 'Premium', 'Nordic', 'Urban', 'Studio', 'Smart', 'Travel', 'Eco'] AS adjectives,
    ARRAY[
      ARRAY['Armchair', 'Bookcase', 'Coffee Table', 'Wardrobe', 'Bed Frame'],
      ARRAY['Speaker', 'Tablet', 'Keyboard', 'Camera', 'Smartwatch'],
      ARRAY['Backpack', 'Water Bottle', 'Desk Lamp', 'Planner', 'Umbrella']
    ] AS nouns,
    ARRAY['Made from sustainable materials', 'Two-year warranty included', 'Everyday essential'] AS descriptions
) AS words;
