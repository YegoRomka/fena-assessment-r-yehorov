import type { ErrorCode, OrderStatus } from '@orders/shared';

export type OrdersPageStatus = 'loading' | 'error' | 'ready';

export interface OrderCardView {
  id: string;
  number: string;
  numberValue: string;
  path: string;
  createdAt: string;
  status: OrderStatus;
  total: string;
  minutesLeft: number | null;
}

export interface OrderStatusStatView {
  status: OrderStatus;
  count: number;
}

export interface OrdersErrorState {
  errorCode: ErrorCode;
  onRetry: () => void;
}
