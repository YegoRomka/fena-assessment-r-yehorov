import type { OrderStatus, PaymentStatus, RefundStatus } from '@orders/shared';

import type { components, operations } from './schema.ts';

type Schemas = components['schemas'];

export type Country = components['schemas']['ProductList']['country'];
export type Currency = components['schemas']['ProductPrice']['currency'];
export type ProductView = components['schemas']['ProductView'];
export type ProductList = components['schemas']['ProductList'];

export type ProductListQuery = NonNullable<operations['ProductsController_getProductList']['parameters']['query']>;
export type ProductQuery = NonNullable<operations['ProductsController_getProduct']['parameters']['query']>;
export type CategoryListQuery = NonNullable<operations['ProductsController_getCategoryList']['parameters']['query']>;
export type Customer = components['schemas']['Customer'];
export type AvailableCoupon = components['schemas']['AvailableCoupon'];
export type OrderItemInput = components['schemas']['OrderItemInput'];
export type OrderPreview = components['schemas']['OrderPreview'];
export type OrderItemView = components['schemas']['OrderItemView'];
export type UnavailableOrderItem = components['schemas']['UnavailableOrderItem'];
export type PreviewOrderBody = components['schemas']['PreviewOrderBody'];
export type CreateOrderBody = components['schemas']['CreateOrderBody'];
export type OrderTotals = components['schemas']['OrderTotals'];
export type OrderCouponView = components['schemas']['OrderCouponView'];
export type ChangeOrderCouponBody = components['schemas']['ChangeOrderCouponBody'];
export type CreateOrderPaymentBody = components['schemas']['CreateOrderPaymentBody'];
export type FailedOrderMessage = components['schemas']['FailedOrderMessage'];
export type RefundView = Omit<Schemas['RefundView'], 'status'> & { status: RefundStatus };
export type PaymentView = Omit<Schemas['PaymentView'], 'status' | 'refunds'> & {
  status: PaymentStatus;
  refunds: RefundView[];
};
export type OrderSummary = Omit<Schemas['OrderSummary'], 'status'> & { status: OrderStatus };
export type OrderStatusCount = Omit<Schemas['OrderStatusCount'], 'status'> & { status: OrderStatus };
export type OrderDetails = Omit<Schemas['OrderDetails'], 'status' | 'payments'> & {
  status: OrderStatus;
  payments: PaymentView[];
};
export type PaymentCheckout = Omit<Schemas['PaymentCheckout'], 'payment'> & { payment: PaymentView | null };
export type OrderRefund = Omit<Schemas['OrderRefund'], 'refund'> & { refund: RefundView | null };
