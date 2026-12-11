export const ORDER_ID = '019b0000-0000-7000-8000-000000000001';

export const PAYMENT_IDS = ['019b0000-0000-7000-8000-000000000002', '019b0000-0000-7000-8000-000000000003'];

export const ORDER_MESSAGE_KEYS = [
  `order:${ORDER_ID}:created`,
  `order:${ORDER_ID}:canceled`,
  `order:${ORDER_ID}:expired`,
  `order:${ORDER_ID}:paid`,
  `order:${ORDER_ID}:refunded`,
];

export const PAYMENT_MESSAGE_KEYS = PAYMENT_IDS.map((paymentId) => `payment:${paymentId}:refunded`);

export const STATEMENT_MESSAGE_KEY_PATTERN = new RegExp(
  `^order:${ORDER_ID}:statement:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$`,
);
