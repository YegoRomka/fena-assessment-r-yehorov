import { getOptionalBooleanEnv, getRequiredPortEnv, getRequiredUrlEnv } from './env.js';

export interface ApiConfig {
  port: number;
  frontendUrl: string;
  devEndpointsEnabled: boolean;
}

export function getApiConfig(): ApiConfig {
  return {
    port: getRequiredPortEnv('PORT'),
    frontendUrl: getRequiredUrlEnv('FRONTEND_URL'),
    devEndpointsEnabled: getOptionalBooleanEnv('API_DEV_ENDPOINTS_ENABLED'),
  };
}
