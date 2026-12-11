import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getOrderMessageKeys, getOrderStatementMessageKey } from './order-message-keys.js';
import {
  ORDER_ID,
  ORDER_MESSAGE_KEYS,
  PAYMENT_IDS,
  PAYMENT_MESSAGE_KEYS,
  STATEMENT_MESSAGE_KEY_PATTERN,
} from './order-message-keys.test.constants.js';

describe('getOrderMessageKeys', () => {
  it('gives the keys of every order message and of every payment refund', () => {
    assert.deepEqual(
      new Set(getOrderMessageKeys(ORDER_ID, PAYMENT_IDS)),
      new Set([...ORDER_MESSAGE_KEYS, ...PAYMENT_MESSAGE_KEYS]),
    );
  });

  it('gives only the order keys without payments', () => {
    assert.deepEqual(new Set(getOrderMessageKeys(ORDER_ID, [])), new Set(ORDER_MESSAGE_KEYS));
  });
});

describe('getOrderStatementMessageKey', () => {
  it('gives a new key for every statement', () => {
    const firstKey = getOrderStatementMessageKey(ORDER_ID);
    const secondKey = getOrderStatementMessageKey(ORDER_ID);

    assert.match(firstKey, STATEMENT_MESSAGE_KEY_PATTERN);
    assert.match(secondKey, STATEMENT_MESSAGE_KEY_PATTERN);
    assert.notEqual(firstKey, secondKey);
  });
});
