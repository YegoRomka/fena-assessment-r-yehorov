import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { escapeHtml } from './escape-html.js';
import { ESCAPED_HTML_PRODUCT_NAME, HTML_PRODUCT_NAME, SPECIAL_CHARACTER_CASES } from './escape-html.test.constants.js';

describe('escapeHtml', () => {
  for (const { name, value, expected } of SPECIAL_CHARACTER_CASES) {
    it(name, () => {
      assert.equal(escapeHtml(value), expected);
    });
  }

  it('turns a product name with HTML into text', () => {
    assert.equal(escapeHtml(HTML_PRODUCT_NAME), ESCAPED_HTML_PRODUCT_NAME);
  });
});
