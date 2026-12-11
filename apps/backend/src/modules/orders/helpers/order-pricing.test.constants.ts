export const VAT_RATE_PERCENTAGE = 20;

export const STATIONERY_CATEGORY = 'stationery';

export const BOOKS_CATEGORY = 'books';

export const STATIONERY_LINE = { category: STATIONERY_CATEGORY, quantity: 2, priceMinor: 1_000 };

export const BOOKS_LINE = { category: BOOKS_CATEGORY, quantity: 1, priceMinor: 2_500 };

export const ALL_ITEMS_COUPON = { category: null, discountPercentage: 10 };

export const STATIONERY_COUPON = { category: STATIONERY_CATEGORY, discountPercentage: 10 };

export const FULL_DISCOUNT_COUPON = { category: null, discountPercentage: 100 };

export const STATIONERY_LINE_WITHOUT_COUPON = {
  unitPriceWithVatMinor: 1_200,
  subtotalMinor: 2_000,
  discountMinor: 0,
  afterDiscountMinor: 2_000,
  vatMinor: 400,
  totalMinor: 2_400,
};

export const STATIONERY_LINE_WITH_COUPON = {
  unitPriceWithVatMinor: 1_200,
  subtotalMinor: 2_000,
  discountMinor: 200,
  afterDiscountMinor: 1_800,
  vatMinor: 360,
  totalMinor: 2_160,
};

export const BOOKS_LINE_WITHOUT_COUPON = {
  unitPriceWithVatMinor: 3_000,
  subtotalMinor: 2_500,
  discountMinor: 0,
  afterDiscountMinor: 2_500,
  vatMinor: 500,
  totalMinor: 3_000,
};

export const BOOKS_LINE_WITH_COUPON = {
  unitPriceWithVatMinor: 3_000,
  subtotalMinor: 2_500,
  discountMinor: 250,
  afterDiscountMinor: 2_250,
  vatMinor: 450,
  totalMinor: 2_700,
};

export const ROUNDING_VAT_RATE_PERCENTAGE = 10;

export const ROUNDING_LINE = { category: STATIONERY_CATEGORY, quantity: 1, priceMinor: 5 };

export const ROUNDING_LINE_VAT_MINOR = 1;

export const ROUNDING_LINE_COUNT = 2;

export const DISCOUNT_ROUNDING_LINE = { category: STATIONERY_CATEGORY, quantity: 1, priceMinor: 1_005 };

export const DISCOUNT_ROUNDING_COUPON = { category: null, discountPercentage: 10 };

export const DISCOUNT_ROUNDING_LINE_AMOUNTS = {
  unitPriceWithVatMinor: 1_206,
  subtotalMinor: 1_005,
  discountMinor: 101,
  afterDiscountMinor: 904,
  vatMinor: 181,
  totalMinor: 1_085,
};
