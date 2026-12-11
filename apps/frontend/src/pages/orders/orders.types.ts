import type { ErrorCode, OrderStatus } from '@orders/shared';

export type OrdersPageStatus = 'loading' | 'error' | 'empty' | 'ready';

export interface OrderCardView {
  id: string;
  number: string;
  path: string;
  createdAt: string;
  status: OrderStatus;
  total: string;
  minutesLeft: number | null;
}

export interface OrdersErrorState {
  errorCode: ErrorCode;
  onRetry: () => void;
}
