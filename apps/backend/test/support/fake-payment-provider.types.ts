import type { FakeCreateFailure, FakePaymentStatus } from './fake-payment-provider.constants.js';

export type FakePaymentStatus = (typeof FakePaymentStatus)[keyof typeof FakePaymentStatus];

export type FakeCreateFailure = (typeof FakeCreateFailure)[keyof typeof FakeCreateFailure];

export interface FakePayment {
  id: string;
  status: FakePaymentStatus;
  amountMinor: number;
  currency: string;
  merchantReference: string;
  failureReason: string | null;
}

export type BeforeCreateResponseHook = (payment: FakePayment) => Promise<void>;
