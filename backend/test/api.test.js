// Run with a server already started against a throwaway database: npm test
const test = require('node:test');
const assert = require('node:assert');

const base = process.env.TEST_URL || 'http://localhost:5000/api';
const call = (path, method = 'GET', body) =>
  fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });

test('health check responds', async () => assert.strictEqual((await call('/health')).status, 200));
test('cart needs a login', async () => assert.strictEqual((await call('/cart')).status, 401));
test('operator injection cannot log in', async () =>
  assert.strictEqual((await call('/auth/login', 'POST', { email: { $gt: '' }, password: 'x' })).status, 400));
test('a made-up reset token is rejected', async () =>
  assert.strictEqual((await call('/auth/reset-password', 'POST', { token: 'a'.repeat(64), password: 'password123' })).status, 400));
