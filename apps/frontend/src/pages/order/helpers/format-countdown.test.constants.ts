export const COUNTDOWN_CASES = [
  { name: 'formats whole minutes', msLeft: 300_000, expected: '5:00' },
  { name: 'pads seconds', msLeft: 9_000, expected: '0:09' },
  { name: 'rounds seconds up', msLeft: 61_200, expected: '1:02' },
  { name: 'gives 0:00 at expiresAt', msLeft: 0, expected: '0:00' },
  { name: 'gives 0:00 past expiresAt', msLeft: -5_000, expected: '0:00' },
] as const;
