import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { Database } from '../src/database';
import { OperationsController, PublicCatalogController } from '../src/operations';
import { AdminGuard, type AdminRequest } from '../src/auth';
import { hashToken } from '../src/security';

// Opt-in only: never load .env or run against an implicitly selected database.
test('PostgreSQL commerce ledger, rollback, concurrency, authorization and public projection', { skip: !process.env.OPERATIONS_TEST_DATABASE_URL }, async () => {
  const url = new URL(process.env.OPERATIONS_TEST_DATABASE_URL!);
  assert.ok(['127.0.0.1', 'localhost'].includes(url.hostname) && url.pathname.endsWith('_test'), 'Requires an explicitly named local test database');
  const db = new Database({ datasources: { db: { url: url.toString() } } });
  const controller = new OperationsController(db);
  const suffix = randomUUID();
  const cookieId = `cookie-${suffix}`;
  const variantId = `variant-${suffix}`;
  const admin = await db.admin.create({ data: { email: `${suffix}@example.invalid`, passwordHash: 'not-a-login-password' } });
  const req = { adminId: admin.id } as AdminRequest;
  const cmd = (kind: string, data: unknown, requestId = randomUUID()) => controller.command({ kind, data, requestId }, req);
  const date = new Date().toISOString().slice(0, 10);
  const catalog = { version: suffix, cookies: [{ id: cookieId, name: 'Integration cookie' }], jars: [{ id: 'test-jar', name: 'Integration jar', code: '' }], variants: [{ id: variantId, cookieId, jarId: 'test-jar', grams: 100, price: 20000 }], parcels: [{ id: 'test-parcel', name: 'Integration duo', jars: ['test-jar', 'test-jar'], packagingPrice: 5000 }] };
  try {
    await controller.catalog({ requestId: randomUUID(), catalog }, req);
    assert.deepEqual(await new PublicCatalogController(db).catalog(), catalog);
    await assert.rejects(controller.catalog({ requestId: randomUUID(), catalog: { ...catalog, cost: 100 } }, req));
    const unit = await db.unit.upsert({ where: { code: 'g' }, create: { code: 'g', name: 'Gram', dimension: 'MASS' }, update: {} });
    const pcs = await db.unit.upsert({ where: { code: 'pcs' }, create: { code: 'pcs', name: 'Piece', dimension: 'COUNT' }, update: {} });
    const material = await db.item.create({ data: { sku: `M-${suffix}`, name: 'Test flour', kind: 'MATERIAL', unitId: unit.id } });
    const packaging = await db.item.create({ data: { sku: `P-${suffix}`, name: 'Test packaging', kind: 'PACKAGING', unitId: pcs.id } });
    const receipt = async (itemId: string, quantity: string, totalCost: string, batch: string, occurredAt = date) => db.stockEntry.create({ data: { requestId: randomUUID(), itemId, kind: 'OPENING', quantity, totalCost, batch, occurredAt: new Date(occurredAt), reference: suffix, actorId: admin.id } });
    await receipt(material.id, '1000', '10000', 'FIFO-1', '2020-01-01');
    await receipt(material.id, '1000', '20000', 'FIFO-2', '2020-01-02');
    await receipt(packaging.id, '20', '2000', 'Containers');
    const recipe = await cmd('RECIPE', { cookieId, name: suffix, yieldGrams: '1000', ingredients: [{ itemId: material.id, quantity: '1000' }] });
    const production = { recipeId: recipe.id, multiplier: '1.5', yieldGrams: '1500', overhead: '500', batch: suffix, occurredAt: date, expiresAt: '2099-01-01' };
    const requestId = randomUUID();
    const produced = await cmd('PRODUCTION', production, requestId);
    assert.equal((produced.data as any).cost, '20500.00');
    assert.deepEqual((produced.data as any).materialAllocations.map((a: any) => a.quantity), ['1000', '500']);
    await assert.rejects(cmd('PRODUCTION', production, requestId));
    const before = await db.operation.count();
    await assert.rejects(cmd('PRODUCTION', production));
    assert.equal(await db.operation.count(), before, 'Failed consumption must roll back');
    const packing = { variantId, quantity: 10, packagingItemId: packaging.id, batch: suffix, occurredAt: date };
    const race = await Promise.allSettled([cmd('PACKING', packing), cmd('PACKING', packing)]);
    assert.equal(race.filter(r => r.status === 'fulfilled').length, 1, 'Only one concurrent consumer can use 1000 of the remaining 1500g');
    const selection = { mode: 'parcel', container: 'test-parcel', cookies: [cookieId, cookieId], quantity: 2 };
    const order = await cmd('ORDER', { customer: 'Integration', reference: suffix, selections: [selection], shipping: '0' });
    assert.equal((order.data as any).subtotal, 90000);
    await cmd('ORDER_STATUS', { orderId: order.id, status: 'CONFIRMED' });
    const dispatched = await cmd('ORDER_STATUS', { orderId: order.id, status: 'DISPATCHED', parcelPackaging: [{ parcelId: 'test-parcel', itemId: packaging.id }] });
    assert.equal((dispatched.data as any).packedAllocations.reduce((s: number, a: any) => s + Number(a.quantity), 0), 4);
    await assert.rejects(cmd('ORDER_STATUS', { orderId: order.id, status: 'DISPATCHED' }));
    const draft = await cmd('ORDER', { customer: 'Integration', reference: suffix, selections: [selection] });
    await assert.rejects(cmd('ORDER_STATUS', { orderId: draft.id, status: 'CONFIRMED' }));
    const guard = new AdminGuard(db);
    const context = (cookies: object) => ({ switchToHttp: () => ({ getRequest: () => ({ cookies }) }) }) as any;
    await assert.rejects(guard.canActivate(context({})));
    const token = 'a'.repeat(64);
    const { cookieName } = await import('../src/security');
    await db.session.upsert({ where: { tokenHash: hashToken(token) }, create: { tokenHash: hashToken(token), adminId: admin.id, expiresAt: new Date(Date.now() + 60000) }, update: { adminId: admin.id, expiresAt: new Date(Date.now() + 60000) } });
    assert.equal(await guard.canActivate(context({ [cookieName]: token })), true);
    await db.admin.update({ where: { id: admin.id }, data: { active: false } });
    await assert.rejects(guard.canActivate(context({ [cookieName]: token })));
    assert.equal(await db.audit.count({ where: { actorId: admin.id, action: 'ORDER_STATUS' } }), 2);
  } finally {
    // Preserve isolated test records for inspection. Never clear a database here.
    await db.$disconnect();
  }
});
