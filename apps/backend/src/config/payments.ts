export const MOCK_PAYMENT_PROVIDERS = ['mock_a', 'mock_b'] as const;

export type MockPaymentProviderName = (typeof MOCK_PAYMENT_PROVIDERS)[number];

export interface MockPaymentProviderConfig {
  baseUrl: string;
  apiKey: string;
  webhookSecret: string;
  timeoutMs: number;
  signatureToleranceSeconds: number;
}

const MOCK_PAYMENT_PROVIDER_DEFAULTS: Record<
  MockPaymentProviderName,
  { url: string; apiKey: string; webhookSecret: string }
> = {
  mock_a: { url: 'http://localhost:4000', apiKey: 'sk_test_a', webhookSecret: 'whsec_a' },
  mock_b: { url: 'http://localhost:4001', apiKey: 'sk_test_b', webhookSecret: 'whsec_b' },
};

export function getMockPaymentProviderConfig(name: MockPaymentProviderName): MockPaymentProviderConfig {
  const prefix = `PAYMENT_${name.toUpperCase()}_`;
  const defaults = MOCK_PAYMENT_PROVIDER_DEFAULTS[name];

  return {
    baseUrl: process.env[`${prefix}URL`] ?? defaults.url,
    apiKey: process.env[`${prefix}API_KEY`] ?? defaults.apiKey,
    webhookSecret: process.env[`${prefix}WEBHOOK_SECRET`] ?? defaults.webhookSecret,
    timeoutMs: 10_000,
    signatureToleranceSeconds: 300,
  };
}

export function getFrontendUrl(): string {
  return process.env.FRONTEND_URL ?? 'http://localhost:5173';
}
