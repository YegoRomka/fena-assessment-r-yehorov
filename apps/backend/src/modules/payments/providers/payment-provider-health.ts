import { Injectable, Logger } from '@nestjs/common';

import { HEALTH_CACHE_TTL_MS } from './payment-provider-health.constants.js';
import type { HealthEntry } from './payment-provider-health.types.js';
import { PaymentProviderRegistry } from './payment-provider-registry.js';
import type { PaymentProvider } from './payment-provider.js';

@Injectable()
export class PaymentProviderHealth {
  private readonly logger = new Logger(PaymentProviderHealth.name);
  private readonly entries = new Map<string, HealthEntry>();

  constructor(private readonly paymentProviders: PaymentProviderRegistry) {}

  async getAvailableProviderNames(): Promise<string[]> {
    const providers = this.paymentProviders.getProviders();
    const availability = await Promise.all(providers.map((provider) => this.isAvailable(provider)));

    return providers.filter((_, index) => availability[index]).map((provider) => provider.name);
  }

  isAvailable(provider: PaymentProvider): Promise<boolean> {
    const now = Date.now();
    const entry = this.entries.get(provider.name);

    if (entry && now - entry.checkedAt < HEALTH_CACHE_TTL_MS) {
      return entry.check;
    }

    const check = provider.checkHealth().then(
      () => true,
      (error: unknown) => {
        this.logger.warn(`Payment provider ${provider.name} is unavailable: ${String(error)}`);

        return false;
      },
    );

    this.entries.set(provider.name, { checkedAt: now, check });

    return check;
  }
}
