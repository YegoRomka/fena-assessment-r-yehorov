import { getRequiredEnv, getRequiredUrlEnv } from './env.js';
import { PAYMENT_PROVIDER_TIMEOUT_MS, WEBHOOK_SIGNATURE_TOLERANCE_SECONDS } from './payments.constants.js';

export const MOCK_PAYMENT_PROVIDERS = ['mock_a', 'mock_b'] as const;

export type MockPaymentProviderName = (typeof MOCK_PAYMENT_PROVIDERS)[number];

export interface MockPaymentProviderConfig {
  baseUrl: string;
  apiKey: string;
  webhookSecret: string;
  timeoutMs: number;
  signatureToleranceSeconds: number;
}

export function getMockPaymentProviderConfig(name: MockPaymentProviderName): MockPaymentProviderConfig {
  const prefix = `PAYMENT_${name.toUpperCase()}_`;

  return {
    baseUrl: getRequiredUrlEnv(`${prefix}URL`),
    apiKey: getRequiredEnv(`${prefix}API_KEY`),
    webhookSecret: getRequiredEnv(`${prefix}WEBHOOK_SECRET`),
    timeoutMs: PAYMENT_PROVIDER_TIMEOUT_MS,
    signatureToleranceSeconds: WEBHOOK_SIGNATURE_TOLERANCE_SECONDS,
  };
}
