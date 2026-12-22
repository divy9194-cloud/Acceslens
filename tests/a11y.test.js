const test = require('node:test');
const assert = require('node:assert');
const { ratio, issue, score } = require('../js/a11y.js');

test('contrast ratio', () => {
  assert.strictEqual(Math.round(ratio('#000000', '#ffffff')), 21);
  assert.ok(ratio('#767676', '#ffffff') >= 4.5);
  assert.ok(ratio('#777777', '#ffffff') < 4.5);
});
test('unapproved image is flagged', () => {
  assert.match(issue({ type: 'img' }), /Alt text/);
  assert.strictEqual(issue({ type: 'img', ok: true }), '');
});
test('score', () => {
  assert.strictEqual(score([{ type: 'h1' }]), 100);
  assert.strictEqual(score([{ type: 'p', fg: '#aaaaaa' }]), 60);
});
