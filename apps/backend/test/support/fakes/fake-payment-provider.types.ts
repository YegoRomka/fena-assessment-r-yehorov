import type { FakeCreateFailure, FakePaymentStatus, FakeRefundStatus } from './fake-payment-provider.constants.js';

export type FakePaymentStatus = (typeof FakePaymentStatus)[keyof typeof FakePaymentStatus];

export type FakeRefundStatus = (typeof FakeRefundStatus)[keyof typeof FakeRefundStatus];

export type FakeCreateFailure = (typeof FakeCreateFailure)[keyof typeof FakeCreateFailure];

export interface FakePayment {
  id: string;
  status: FakePaymentStatus;
  amountMinor: number;
  currency: string;
  merchantReference: string;
  failureReason: string | null;
}

export interface FakeRefund {
  id: string;
  status: FakeRefundStatus;
  paymentId: string;
  amountMinor: number;
  currency: string;
  merchantReference: string;
  failureReason: string | null;
}

export type BeforeCreateResponseHook = (payment: FakePayment) => Promise<void>;
