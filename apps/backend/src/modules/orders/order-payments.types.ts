import type { OrderStatus } from '@orders/shared';

import type { Order } from '#common/entities/order.entity.js';
import type { Payment } from '#common/entities/payment.entity.js';

export interface LockedOrder {
  id: string;
  status: OrderStatus;
}

export interface PayableOrder extends LockedOrder {
  currency: Order['currency'];
  totalMinor: number;
  withinPaymentWindow: boolean;
  pendingPayment: Payment | null;
}

export type RefundedAmount = Pick<Payment, 'amountMinor' | 'currency'>;

export type RefundedPayment = RefundedAmount & Pick<Payment, 'id'>;

export type OrderWithPendingPayment = Order & { pendingPayment?: Payment };
