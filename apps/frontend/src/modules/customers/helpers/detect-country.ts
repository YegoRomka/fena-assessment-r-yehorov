import type { Country } from '#common/api/api-types.ts';

const IRISH_TIME_ZONE = 'Europe/Dublin';

export function detectCountry(): Country {
  return Intl.DateTimeFormat().resolvedOptions().timeZone === IRISH_TIME_ZONE ? 'IE' : 'GB';
}
