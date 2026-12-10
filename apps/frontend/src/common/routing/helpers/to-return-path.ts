import { PATHS } from '../paths.ts';

export function toReturnPath(state: unknown): string {
  const returnTo =
    typeof state === 'object' && state !== null && 'returnTo' in state && typeof state.returnTo === 'string'
      ? state.returnTo
      : null;

  if (!returnTo?.startsWith('/') || returnTo.startsWith('//') || returnTo.startsWith(PATHS.login)) {
    return PATHS.shop;
  }

  return returnTo;
}
