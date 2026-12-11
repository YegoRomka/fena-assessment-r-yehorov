import { SeedCouponCode, SeedCustomerEmail, SeedCustomerId, SeedProductId } from '../support/seed-data.constants.js';

export const ALICE = { id: SeedCustomerId.Alice, email: SeedCustomerEmail.Alice };

export const BOB = { id: SeedCustomerId.Bob, email: SeedCustomerEmail.Bob };

export const CAROL_EMAIL = SeedCustomerEmail.Carol;

export const DANIEL = { id: SeedCustomerId.Daniel, email: SeedCustomerEmail.Daniel };

export const UNKNOWN_EMAIL = 'unknown@example.com';

export const UNKNOWN_PRODUCT_ID = 'P999';

export const UNKNOWN_COUPON_CODE = 'NOSUCHCODE';

export const GB = { country: 'GB', vatRatePercentage: 20 };

export const IE = { country: 'IE', vatRatePercentage: 23 };

export const GBP = 'GBP';

export const EUR = 'EUR';

export const NO_DISCOUNT_MINOR = 0;

export const B1 = {
  items: [{ productId: SeedProductId.OakDiningTable, quantity: 1 }],
  totals: { subtotalMinor: 45_000, discountMinor: 0, afterDiscountMinor: 45_000, vatMinor: 9_000, totalMinor: 54_000 },
};

export const B2 = {
  items: [
    { productId: SeedProductId.OakDiningTable, quantity: 2 },
    { productId: SeedProductId.Laptop, quantity: 1 },
    { productId: SeedProductId.Notebook, quantity: 5 },
  ],
  lineVatMinor: [23_920, 23_000, 516],
  totals: {
    subtotalMinor: 206_244,
    discountMinor: 0,
    afterDiscountMinor: 206_244,
    vatMinor: 47_436,
    totalMinor: 253_680,
  },
};

export const B3_CAROL_TOTAL_MINOR = 62_400;

export const B3_DANIEL_TOTAL_MINOR = 55_350;

export const COUPON_ITEMS = [
  { productId: SeedProductId.OakDiningTable, quantity: 1 },
  { productId: SeedProductId.Laptop, quantity: 1 },
];

export const B4 = { couponCode: SeedCouponCode.AllItems10, lineDiscountMinor: [4_500, 9_000] };

export const B5 = { couponCode: SeedCouponCode.Furniture20, lineDiscountMinor: [9_000, 0] };

export const B6 = {
  couponCode: SeedCouponCode.OtherCategory30,
  items: [
    { productId: SeedProductId.OakDiningTable, quantity: 1 },
    { productId: SeedProductId.Notebook, quantity: 1 },
  ],
  lineDiscountMinor: [0, 120],
};

export const LAPTOP_ITEMS = [{ productId: SeedProductId.Laptop, quantity: 1 }];

export const B9 = { couponCode: SeedCouponCode.Shared, aliceDiscountMinor: 4_500, bobDiscountMinor: 15_000 };

export const B10_COUPON_CODE = SeedCouponCode.Electronics15;

export const SOLD_OUT_ITEMS = [{ productId: SeedProductId.Monitor4K, quantity: 1 }];

export const LAST_UNIT = { productId: SeedProductId.DesignerChair, stock: 1, soldOutStock: 0 };

export const PRE_ORDER_ITEMS = [{ productId: SeedProductId.GameConsole, quantity: 2 }];

export const BACKORDER_ITEMS = [{ productId: SeedProductId.StandingDesk, quantity: 5 }];

export const B15 = {
  items: [{ productId: SeedProductId.BallpointPen, quantity: 3 }],
  gb: {
    couponCode: SeedCouponCode.AllItems10,
    totals: { subtotalMinor: 597, discountMinor: 60, afterDiscountMinor: 537, vatMinor: 107, totalMinor: 644 },
  },
  ie: {
    couponCode: SeedCouponCode.OtherCategory30,
    totals: { subtotalMinor: 597, discountMinor: 179, afterDiscountMinor: 418, vatMinor: 96, totalMinor: 514 },
  },
};

export const B16_COUPON_CODE = SeedCouponCode.Electronics15;

export const B19 = {
  couponCode: SeedCouponCode.AllItems10,
  availableItems: [
    { productId: SeedProductId.OakDiningTable, quantity: 1 },
    { productId: SeedProductId.BallpointPen, quantity: 3 },
  ],
  unavailableItems: [
    { productId: SeedProductId.WirelessHeadphones, quantity: 1 },
    { productId: SeedProductId.Monitor4K, quantity: 1 },
    { productId: UNKNOWN_PRODUCT_ID, quantity: 1 },
  ],
};

export const USED_COUPON_CODE = SeedCouponCode.Used15;

export const BOB_COUPON_CODE = SeedCouponCode.Electronics25;

export const MAX_ORDER_ITEM_QUANTITY = 10_000;

export const MAX_ORDER_ITEMS = 100;

export const OUT_OF_RANGE_QUANTITIES = [0, -1, MAX_ORDER_ITEM_QUANTITY + 1];

export const EUR_ONLY_ITEMS = [{ productId: SeedProductId.WirelessHeadphones, quantity: 1 }];

export const GBP_ONLY_ITEMS = [{ productId: SeedProductId.LeatherSofa, quantity: 1 }];

export const UNPRICED_ITEMS = [{ productId: SeedProductId.PrototypeLamp, quantity: 1 }];

export const TWO_LAST_UNITS_ITEMS = [{ productId: SeedProductId.DesignerChair, quantity: 2 }];

export const MIXED_ITEMS = [
  { productId: SeedProductId.OakDiningTable, quantity: 1 },
  { productId: SeedProductId.Monitor4K, quantity: 1 },
];

export const REPEATED_PRODUCT_ITEMS = [
  { productId: SeedProductId.OakDiningTable, quantity: 1 },
  { productId: SeedProductId.OakDiningTable, quantity: 2 },
];

export const FORBIDDEN_BODY_FIELDS = [{ currency: EUR }, { deliveryCountry: IE.country }];
