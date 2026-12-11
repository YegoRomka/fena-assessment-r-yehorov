import type { Order } from '#common/entities/order.entity.js';
import type { Payment } from '#common/entities/payment.entity.js';
import type { LockedOrder } from '#modules/orders/orders.types.js';

export interface PayableOrder extends LockedOrder {
  currency: Order['currency'];
  totalMinor: number;
  pendingPayment: Payment | null;
}

export type RefundedAmount = Pick<Payment, 'amountMinor' | 'currency'>;

export type RefundedPayment = RefundedAmount & Pick<Payment, 'id'>;

export type OrderWithPendingPayment = Order & { pendingPayment?: Payment };
