import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashToken, passwordHash, verifyPassword } from '../src/security';
import { stockSchema, unitSchema } from '../src/validation';

test('salted passwords and session token hashing', () => {
  const hash = passwordHash('a long private password');
  assert.ok(verifyPassword('a long private password', hash));
  assert.ok(!verifyPassword('incorrect', hash));
  assert.notEqual(hash, passwordHash('a long private password'));
  assert.notEqual(hashToken('secret'), 'secret');
});
const stock = {
  requestId: 'b4105e66-d80a-4e3f-848f-0848d214f095', itemId: 'b4105e66-d80a-4e3f-848f-0848d214f096',
  kind: 'OPENING', quantity: '1200.125', totalCost: '75000.50', batch: 'Opening 1', occurredAt: '2026-11-01', reference: 'Count sheet 1',
};
test('decimal stock input preserves exact strings and requires purchase supplier', () => {
  assert.equal(stockSchema.parse(stock).quantity, '1200.125');
  for (const quantity of ['0', '-1', '1e3', '1.1234', 'NaN']) assert.ok(!stockSchema.safeParse({ ...stock, quantity }).success);
  assert.ok(!stockSchema.safeParse({ ...stock, kind: 'RECEIPT' }).success);
  assert.ok(!stockSchema.safeParse({ ...stock, totalCost: '1.001' }).success);
  assert.ok(!stockSchema.safeParse({ ...stock, expiresAt: '2026-10-31' }).success);
  assert.ok(!stockSchema.safeParse({ ...stock, occurredAt: '2026-02-30' }).success);
});
test('base units cannot be ambiguous conversions', () => {
  assert.ok(unitSchema.safeParse({ code: 'g', name: 'Gram', dimension: 'MASS' }).success);
  assert.ok(!unitSchema.safeParse({ code: 'kg', name: 'Kilogram', dimension: 'MASS' }).success);
  assert.ok(!unitSchema.safeParse({ code: 'g', name: 'Gram', dimension: 'COUNT' }).success);
});
