import type { PaymentProvider } from './payment-provider.js';

export class PaymentProviderRegistry {
  private readonly providersByName: ReadonlyMap<string, PaymentProvider>;

  constructor(private readonly providers: readonly [PaymentProvider, ...PaymentProvider[]]) {
    this.providersByName = new Map(providers.map((provider) => [provider.name, provider]));
  }

  getProviderByName(name: string): PaymentProvider {
    const provider = this.providersByName.get(name);

    if (!provider) {
      throw new Error(`Unknown payment provider ${name}`);
    }

    return provider;
  }

  findProviderByName(name: string): PaymentProvider | undefined {
    return this.providersByName.get(name);
  }

  getProviders(): readonly PaymentProvider[] {
    return this.providers;
  }

  getProviderNames(): string[] {
    return this.providers.map((provider) => provider.name);
  }

  getDefaultProvider(): PaymentProvider {
    return this.providers[0];
  }
}
