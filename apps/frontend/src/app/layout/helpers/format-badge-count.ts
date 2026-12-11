import { MAX_BADGE_COUNT } from '../app-layout.constants.ts';

export function formatBadgeCount(count: number): string {
  return count > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : String(count);
}
