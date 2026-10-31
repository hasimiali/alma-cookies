// Run only against an isolated migrated database: never production.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { passwordHash } from '../src/security';

test('real PostgreSQL: authorization, origin, decimal stock, duplicate protection, audit and logout', async () => {
  assert.equal(process.env.ALLOW_TEST_DATABASE, 'yes', 'Explicit isolated database opt-in required');
  const db = new PrismaClient();
  const origin = 'http://127.0.0.1:3100';
  const suffix = randomUUID();
  const email = `test-${suffix}@example.invalid`;
  const password = randomBytes(24).toString('hex');
  const admin = await db.admin.create({ data: { email, passwordHash: passwordHash(password) } });
  let cookie = '';
  async function call(path: string, body?: unknown, authenticated = true, requestOrigin = origin) {
    return fetch(`${process.env.API_TEST_URL ?? 'http://127.0.0.1:4000'}/api/admin/${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', Origin: requestOrigin, ...(authenticated ? { Cookie: cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }
  try {
    assert.equal((await call('inventory', undefined, false)).status, 401);
    assert.equal((await call('dashboard', undefined, false)).status, 401);
    assert.equal((await call('stock', {}, false)).status, 401);
    assert.equal((await call('auth/login', { email, password }, false, 'https://evil.invalid')).status, 403);
    assert.equal((await call('auth/login', { email, password: 'wrong' }, false)).status, 401);
    const login = await call('auth/login', { email, password }, false);
    assert.equal(login.status, 201);
    assert.match(login.headers.get('set-cookie')!, /HttpOnly/i);
    cookie = login.headers.get('set-cookie')!.split(';')[0];
    assert.equal((await call('auth/me')).status, 200);
    const dashboard = await call('dashboard');
    assert.equal(dashboard.status, 200);
    const summary = await dashboard.json();
    assert.equal(typeof summary.expiringCount, 'number');
    assert.equal(typeof summary.expiredCount, 'number');
    assert.ok(Array.isArray(summary.expiring));
    const session = await db.session.findFirstOrThrow({ where: { adminId: admin.id } });
    assert.notEqual(session.tokenHash, cookie.split('=')[1]);
    let unit = await db.unit.findUnique({ where: { code: 'g' } });
    if (!unit) {
      const response = await call('units', { code: 'g', name: 'Gram', dimension: 'MASS' });
      assert.equal(response.status, 201); unit = await response.json();
    }
    const itemResponse = await call('items', { sku: suffix, name: 'Integration test only', kind: 'MATERIAL', unitId: unit!.id });
    assert.equal(itemResponse.status, 201);
    const item = await itemResponse.json();
    const entry = { requestId: randomUUID(), itemId: item.id, kind: 'OPENING', quantity: '100.125', totalCost: '25000.25', batch: suffix, occurredAt: '2026-11-01', reference: 'Test count' };
    assert.equal((await call('stock', { ...entry, quantity: '-1' })).status, 400);
    assert.equal((await call('stock', entry)).status, 201);
    assert.equal((await call('stock', entry)).status, 409);
    const supplierResponse = await call('suppliers', { name: suffix });
    assert.equal(supplierResponse.status, 201);
    const supplier = await supplierResponse.json();
    assert.equal((await call('stock', { ...entry, requestId: randomUUID(), kind: 'RECEIPT', supplierId: supplier.id, quantity: '0.875', totalCost: '100.25', expiresAt: '2027-01-01' })).status, 201);
    const inventory = await (await call('inventory')).json();
    const saved = inventory.items.find((i: { id: string }) => i.id === item.id);
    assert.equal(saved.quantity, '101');
    assert.equal(saved.incomingCost, '25100.5');
    assert.equal(await db.audit.count({ where: { actorId: admin.id, action: { startsWith: 'STOCK_' } } }), 2);
    const before = await db.stockEntry.count();
    assert.equal((await call('stock', { ...entry, requestId: randomUUID(), itemId: randomUUID() })).status, 400);
    assert.equal(await db.stockEntry.count(), before);
    await db.session.update({ where: { tokenHash: session.tokenHash }, data: { expiresAt: new Date(0) } });
    assert.equal((await call('inventory')).status, 401);
    const again = await call('auth/login', { email, password }, false);
    cookie = again.headers.get('set-cookie')!.split(';')[0];
    assert.equal((await call('auth/logout', {})).status, 201);
    assert.equal((await call('inventory')).status, 401);
    assert.equal((await call('audit', undefined, false)).status, 401);
  } finally { await db.$disconnect(); }
});
