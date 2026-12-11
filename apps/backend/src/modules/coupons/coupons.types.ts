export interface RedeemedCoupon {
  code: string;
  discountPercentage: number;
  category: string | null;
}

export interface RedeemedCouponRow {
  code: string;
  discount_percentage: number;
  category: string | null;
}
