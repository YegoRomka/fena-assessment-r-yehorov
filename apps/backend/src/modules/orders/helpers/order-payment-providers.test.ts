import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { OrderStatus, PaymentStatus } from '@orders/shared';

import { FREE_PAYMENT_PROVIDER } from '#common/constants/free-payment-provider.js';
import type { PaymentView } from '#modules/orders/orders.dto.js';
import type { PaymentProviderChoice } from '#modules/orders/orders.types.js';

import { toAvailablePaymentProviders } from './order-payment-providers.js';
import {
  BASE_PAYMENT_VIEW,
  CLOSED_PAYMENT_STATUSES,
  NOT_NEW_STATUSES,
  ORDER_TOTAL_MINOR,
  PAYMENT_PROVIDER,
  PROVIDER_NAMES,
} from './order-payment-providers.test.constants.js';

function buildPayment(provider: string, status: PaymentStatus): PaymentView {
  return { ...BASE_PAYMENT_VIEW, provider, status };
}

function buildOrder(choice: Partial<PaymentProviderChoice>): PaymentProviderChoice {
  return { status: OrderStatus.New, withinPaymentWindow: true, totalMinor: ORDER_TOTAL_MINOR, payments: [], ...choice };
}

describe('toAvailablePaymentProviders', () => {
  for (const status of NOT_NEW_STATUSES) {
    it(`gives none for a ${OrderStatus[status]} order`, () => {
      assert.deepEqual(toAvailablePaymentProviders(buildOrder({ status }), PROVIDER_NAMES), []);
    });
  }

  it('gives none for a New order past its payment window', () => {
    assert.deepEqual(toAvailablePaymentProviders(buildOrder({ withinPaymentWindow: false }), PROVIDER_NAMES), []);
  });

  it('gives none for a zero total order past its payment window', () => {
    const order = buildOrder({ withinPaymentWindow: false, totalMinor: 0 });

    assert.deepEqual(toAvailablePaymentProviders(order, PROVIDER_NAMES), []);
  });

  it('gives only the free provider for a zero total', () => {
    assert.deepEqual(toAvailablePaymentProviders(buildOrder({ totalMinor: 0 }), PROVIDER_NAMES), [
      FREE_PAYMENT_PROVIDER,
    ]);
  });

  it('gives only the provider of the payment in progress', () => {
    const order = buildOrder({ payments: [buildPayment(PAYMENT_PROVIDER, PaymentStatus.Pending)] });

    assert.deepEqual(toAvailablePaymentProviders(order, PROVIDER_NAMES), [PAYMENT_PROVIDER]);
  });

  it('gives every configured provider when no payment is in progress', () => {
    const payments = CLOSED_PAYMENT_STATUSES.map((status) => buildPayment(PAYMENT_PROVIDER, status));

    assert.deepEqual(toAvailablePaymentProviders(buildOrder({}), PROVIDER_NAMES), PROVIDER_NAMES);
    assert.deepEqual(toAvailablePaymentProviders(buildOrder({ payments }), PROVIDER_NAMES), PROVIDER_NAMES);
  });
});
