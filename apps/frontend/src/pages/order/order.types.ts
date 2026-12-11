import type { ErrorCode, OrderStatus } from '@orders/shared';

import type { FailedOrderMessage, RefundView } from '#common/api/api-types.ts';
import type { CouponSelectState } from '#modules/coupons/coupons.types.ts';
import type { OrderTotalsView } from '#modules/orders/orders.types.ts';
import type {
  FailureReasonKey,
  PaymentProviderKey,
  PaymentStatusKey,
  RefundStatusKey,
} from '#modules/payments/payments.types.ts';

export type OrderPageStatus = 'loading' | 'not-found' | 'error' | 'ready';

export interface OrderHeaderView {
  number: string;
  numberValue: string;
  status: OrderStatus;
  createdAt: string;
  countdown: string | null;
}

export interface OrderItemLineView {
  productId: string;
  name: string;
  path: string;
  quantity: number;
  unitPrice: string;
  discount: string | null;
  total: string;
}

export interface OrderCouponLineView {
  code: string;
  percentage: number;
  category: string | null;
}

export interface RefundLineView {
  id: string;
  status: RefundStatusKey;
  reason: RefundView['reason'];
  createdAt: string;
  failureReason: FailureReasonKey | null;
}

export interface PaymentLineView {
  id: string;
  provider: string;
  providerKey: PaymentProviderKey | null;
  status: PaymentStatusKey;
  amount: string;
  createdAt: string;
  failureReason: FailureReasonKey | null;
  refunds: RefundLineView[];
}

export type PaymentNoticeStatus = 'checking' | 'succeeded' | 'failed' | 'canceled';

export type MessageFailureReason = NonNullable<FailedOrderMessage['failureReason']>;

export interface FailedMessageLineView {
  subject: string;
  createdAt: string;
}

export interface FailedMessagesView {
  reason: MessageFailureReason;
  recipient: string;
  messages: FailedMessageLineView[];
}

export type EmailNoticeState =
  | {
      status: 'failed';
      failedMessages: FailedMessagesView;
      isResending: boolean;
      errorCode: ErrorCode | null;
      onResend: () => void;
    }
  | { status: 'resent' };

export interface PayOption {
  provider: string;
  providerKey: PaymentProviderKey | null;
  isPending: boolean;
  onPay: () => void;
}

export interface OrderActionsState {
  payOptions: PayOption[];
  canCancelPayment: boolean;
  isCancelingPayment: boolean;
  canCancelOrder: boolean;
  isCancelingOrder: boolean;
  canRefund: boolean;
  isRefunding: boolean;
  hasPendingRefund: boolean;
  isSendingStatement: boolean;
  isStatementSent: boolean;
  isBusy: boolean;
  errorCode: ErrorCode | null;
  onCancelPayment: () => void;
  onCancelOrder: () => void;
  onRefund: () => void;
  onSendStatement: () => void;
}

export interface OrderSummaryState {
  coupon: OrderCouponLineView | null;
  couponSelect: CouponSelectState | null;
  totals: OrderTotalsView;
  actions: OrderActionsState;
}

export interface OrderErrorState {
  errorCode: ErrorCode;
  onRetry: () => void;
}
