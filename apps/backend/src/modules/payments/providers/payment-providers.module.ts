import { Module } from '@nestjs/common';

import { getMockPaymentProviderConfig, type MockPaymentProviderName } from '#config/payments.js';

import { MockPaymentProvider } from './mock-payment.provider.js';
import { PaymentProviderRegistry } from './payment-provider-registry.js';

function createMockPaymentProvider(name: MockPaymentProviderName): MockPaymentProvider {
  return new MockPaymentProvider(name, getMockPaymentProviderConfig(name));
}

@Module({
  providers: [
    {
      provide: PaymentProviderRegistry,
      useFactory: () =>
        new PaymentProviderRegistry([createMockPaymentProvider('mock_a'), createMockPaymentProvider('mock_b')]),
    },
  ],
  exports: [PaymentProviderRegistry],
})
export class PaymentProvidersModule {}
