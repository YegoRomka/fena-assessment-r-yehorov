import { getRequiredEnv, getRequiredUrlEnv } from './env.js';

export const MOCK_PAYMENT_PROVIDERS = ['mock_a', 'mock_b'] as const;

export type MockPaymentProviderName = (typeof MOCK_PAYMENT_PROVIDERS)[number];

export interface MockPaymentProviderConfig {
  baseUrl: string;
  apiKey: string;
  webhookSecret: string;
  timeoutMs: number;
  healthCheckTimeoutMs: number;
  signatureToleranceSeconds: number;
}

export function getMockPaymentProviderConfig(name: MockPaymentProviderName): MockPaymentProviderConfig {
  const prefix = `PAYMENT_${name.toUpperCase()}_`;

  return {
    baseUrl: getRequiredUrlEnv(`${prefix}URL`),
    apiKey: getRequiredEnv(`${prefix}API_KEY`),
    webhookSecret: getRequiredEnv(`${prefix}WEBHOOK_SECRET`),
    timeoutMs: 10_000,
    healthCheckTimeoutMs: 2_000,
    signatureToleranceSeconds: 300,
  };
}
