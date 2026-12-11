import { OrderStatus, PaymentStatus } from '@orders/shared';

import { FREE_PAYMENT_PROVIDER } from '#common/constants/free-payment-provider.js';
import type { PaymentProviderChoice } from '#modules/orders/orders.types.js';

export function toAvailablePaymentProviders(order: PaymentProviderChoice, providerNames: string[]): string[] {
  if (order.status !== OrderStatus.New || !order.withinPaymentWindow) {
    return [];
  }

  if (order.totalMinor === 0) {
    return [FREE_PAYMENT_PROVIDER];
  }

  const pendingPayment = order.payments.find((payment) => payment.status === PaymentStatus.Pending);

  if (pendingPayment) {
    return [pendingPayment.provider];
  }

  return providerNames;
}
