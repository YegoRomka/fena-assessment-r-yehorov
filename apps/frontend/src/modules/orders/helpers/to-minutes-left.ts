const MS_PER_MINUTE = 60_000;

export function toMinutesLeft(expiresAt: string | null, now: number): number | null {
  if (!expiresAt) {
    return null;
  }

  return Math.max(Math.ceil((new Date(expiresAt).getTime() - now) / MS_PER_MINUTE), 0);
}
