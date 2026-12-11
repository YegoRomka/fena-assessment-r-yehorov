import type { PaymentView } from '#common/api/api-types.ts';
import { formatDateTime } from '#common/helpers/format-date-time.ts';
import { formatMoney } from '#common/helpers/format-money.ts';
import { toFailureReasonKey } from '#modules/payments/helpers/to-failure-reason-key.ts';
import { toPaymentProviderKey } from '#modules/payments/helpers/to-payment-provider-key.ts';
import { PAYMENT_STATUS_KEYS, REFUND_STATUS_KEYS } from '#modules/payments/payments.constants.ts';

import type { PaymentLineView } from '../order.types.ts';

export function toPaymentLineViews(payments: PaymentView[]): PaymentLineView[] {
  return [...payments].reverse().map((payment) => ({
    id: payment.id,
    provider: payment.provider,
    providerKey: toPaymentProviderKey(payment.provider),
    status: PAYMENT_STATUS_KEYS[payment.status],
    amount: formatMoney(payment.amountMinor, payment.currency),
    createdAt: formatDateTime(payment.createdAt),
    failureReason: toFailureReasonKey(payment.failureReason),
    refunds: payment.refunds.map((refund) => ({
      id: refund.id,
      status: REFUND_STATUS_KEYS[refund.status],
      reason: refund.reason,
      createdAt: formatDateTime(refund.createdAt),
      failureReason: toFailureReasonKey(refund.failureReason),
    })),
  }));
}
