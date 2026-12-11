import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatMinor } from './money.js';
import { FORMAT_MINOR_CASES } from './money.test.constants.js';

describe('formatMinor', () => {
  for (const { name, amountMinor, currency, expected } of FORMAT_MINOR_CASES) {
    it(name, () => {
      assert.equal(formatMinor(amountMinor, currency), expected);
    });
  }
});
