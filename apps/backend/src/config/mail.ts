import { getRequiredEnv, getRequiredUrlEnv } from './env.js';
import { MAIL_PROVIDER_TIMEOUT_MS } from './mail.constants.js';

export interface MockMailProviderConfig {
  baseUrl: string;
  apiKey: string;
  timeoutMs: number;
}

export function getMockMailProviderConfig(): MockMailProviderConfig {
  return {
    baseUrl: getRequiredUrlEnv('MAIL_MOCK_URL'),
    apiKey: getRequiredEnv('MAIL_MOCK_API_KEY'),
    timeoutMs: MAIL_PROVIDER_TIMEOUT_MS,
  };
}
