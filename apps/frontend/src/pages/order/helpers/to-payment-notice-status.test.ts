import { OrderStatus, PaymentStatus } from '@orders/shared';
import { describe, expect, it } from 'vitest';

import { BASE_ORDER, BASE_PAYMENT } from '../order.test.constants.ts';
import { LAST_PAYMENT_CASES, SUCCEEDED_NOTICE_STATUS } from './to-payment-notice-status.test.constants.ts';
import { toPaymentNoticeStatus } from './to-payment-notice-status.ts';

describe('toPaymentNoticeStatus', () => {
  for (const status of [OrderStatus.Paid, OrderStatus.Refunded]) {
    it(`gives succeeded for a ${OrderStatus[status]} order whatever its last payment`, () => {
      const payments = [{ ...BASE_PAYMENT, status: PaymentStatus.Failed }];

      expect(toPaymentNoticeStatus({ ...BASE_ORDER, status, payments })).toBe(SUCCEEDED_NOTICE_STATUS);
    });
  }

  for (const { paymentStatus, expected } of LAST_PAYMENT_CASES) {
    it(`gives ${expected} for a ${PaymentStatus[paymentStatus]} last payment`, () => {
      const payments = [
        { ...BASE_PAYMENT, status: PaymentStatus.Failed },
        { ...BASE_PAYMENT, status: paymentStatus },
      ];

      expect(toPaymentNoticeStatus({ ...BASE_ORDER, payments })).toBe(expected);
    });
  }

  it('gives none without payments', () => {
    expect(toPaymentNoticeStatus(BASE_ORDER)).toBeNull();
  });
});
