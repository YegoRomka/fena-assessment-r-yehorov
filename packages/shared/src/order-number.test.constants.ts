export const FORMAT_ORDER_NUMBER_CASES = [
  { name: 'keeps a short number', orderNumber: 7, expected: '7' },
  { name: 'keeps three digits', orderNumber: 999, expected: '999' },
  { name: 'groups thousands', orderNumber: 1_234, expected: '1 234' },
  { name: 'groups millions', orderNumber: 1_234_567, expected: '1 234 567' },
] as const;
