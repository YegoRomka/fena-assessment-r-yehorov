export const SPECIAL_CHARACTER_CASES = [
  { name: 'escapes an ampersand', value: 'A & B', expected: 'A &amp; B' },
  { name: 'escapes a less-than sign', value: 'a < b', expected: 'a &lt; b' },
  { name: 'escapes a greater-than sign', value: 'a > b', expected: 'a &gt; b' },
  { name: 'escapes a double quote', value: 'the "best" pen', expected: 'the &quot;best&quot; pen' },
  { name: 'escapes an entity again instead of keeping it', value: '&lt;', expected: '&amp;lt;' },
  { name: 'keeps plain text', value: 'Notebook A5', expected: 'Notebook A5' },
] as const;

export const HTML_PRODUCT_NAME = '<script>alert("x")</script> & <b>Pen</b>';

export const ESCAPED_HTML_PRODUCT_NAME =
  '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &lt;b&gt;Pen&lt;/b&gt;';
