export function isDevEndpointsEnabled(): boolean {
  return process.env.DEV_ENDPOINTS_ENABLED === 'true';
}
