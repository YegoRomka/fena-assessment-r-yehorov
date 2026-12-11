import { MS_PER_SECOND, SECONDS_PER_MINUTE } from '#common/constants/time.ts';

export function formatCountdown(expiresAt: string | null, now: number): string | null {
  if (!expiresAt) {
    return null;
  }

  const seconds = Math.max(Math.ceil((new Date(expiresAt).getTime() - now) / MS_PER_SECOND), 0);
  const minutes = Math.floor(seconds / SECONDS_PER_MINUTE);

  return `${minutes}:${String(seconds % SECONDS_PER_MINUTE).padStart(2, '0')}`;
}
