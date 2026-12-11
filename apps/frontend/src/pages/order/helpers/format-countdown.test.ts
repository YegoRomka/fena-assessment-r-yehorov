import { describe, expect, it } from 'vitest';

import { NOW } from '../order.test.constants.ts';
import { COUNTDOWN_CASES } from './format-countdown.test.constants.ts';
import { formatCountdown } from './format-countdown.ts';

describe('formatCountdown', () => {
  it.each(COUNTDOWN_CASES)('$name', ({ msLeft, expected }) => {
    expect(formatCountdown(new Date(NOW + msLeft).toISOString(), NOW)).toBe(expected);
  });

  it('gives none without expiresAt', () => {
    expect(formatCountdown(null, NOW)).toBeNull();
  });
});
