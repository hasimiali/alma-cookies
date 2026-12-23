import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { backup } from 'node:sqlite';
import workbook from '../dist/app/workbook.cjs';
import database from '../dist/app/store.cjs';

const catalog = {
  jars: [{ id: 'jar', name: 'Toples' }],
  cookies: [{ id: 'cookie', name: 'Kue' }],
  variants: [{ id: 'sku', jarId: 'jar', cookieId: 'cookie', grams: 250, price: 10000 }],
  parcels: [{ id: 'parcel', name: 'Paket', jars: ['jar', 'jar'], packagingPrice: 5000 }],
};
const recipe = { name: 'Resep', cookieId: 'cookie', yieldGrams: 1000, lines: [{ label: 'Tepung', itemId: 'bahan-3', qty: 1 }], notes: [] };
const imported = { catalog, recipes: [{ ...recipe, id: 'recipe' }], supplies: [{ id: 'bahan-3', name: 'Tepung', unit: 'kg', cost: 4000 }], issues: [], sheets: 1 };
const parcel = { mode: 'parcel', container: 'parcel', cookies: ['cookie', 'cookie'], quantity: 1 };
const localDate = () => new Intl.DateTimeFormat('sv-SE').format(new Date());

test('approved recipe, FIFO production and packing, atomic cash checkout, refund and backup', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'alma-desktop-test-'));
  const path = join(directory, 'store.sqlite');
  let store = database.openStore(path);
  try {
    const { cashier, owner } = store.commands;
    assert.throws(() => cashier.openShift(0), /Pemilik/);
    store.authenticate('123456');
    assert.throws(() => store.authenticate('111111'), /salah/);
    owner.importWorkbook(imported);
    assert.throws(() => owner.importWorkbook(imported), /sudah/);
    assert.throws(() => owner.produce({ id: 'recipe' }), /belum disetujui/);
    owner.recipe({ ...recipe, id: 'recipe' });
    const receive = (sku, qty, cost, expiry = '') => owner.receive({ sku, qty, cost, expiry, note: 'Test' });
    receive('bahan-3', 1, 1000, '2000-01-01');
    receive('bahan-3', 0.5, 1000);
    receive('bahan-3', 1, 5000);
    receive('toples:jar', 4, 4000);
    owner.produce({ id: 'recipe', batches: 1, yieldGrams: 1000, overhead: 500, expiry: '' });
    assert.equal(owner.state().events[0].data.cost, 4000);
    owner.pack({ id: 'sku', count: 4 });
    const checkout = { request: 'one', selections: [parcel], cash: 30000, expected: 25000 };
    cashier.openShift(10000);
    assert.throws(() => cashier.sell({ ...checkout, cash: 24000 }), /kurang/);
    assert.throws(() => cashier.sell(checkout), /Stok tidak cukup/);
    assert.equal(cashier.state().availability['jual:sku'], 4);
    receive('kemasan:parcel', 2, 6000);
    const receipt = cashier.sell(checkout);
    assert.equal(receipt.lines[0].packaging, 5000);
    assert.equal(receipt.cash - receipt.total, 5000);
    assert.equal(cashier.sell(checkout).id, receipt.id);
    assert.equal(cashier.state().availability['jual:sku'], 2);
    assert.equal(cashier.state().availability['kemasan:parcel'], 1);
    assert.equal(owner.report(localDate()).sales.cost, 7000);
    assert.deepEqual(owner.state().today, { date: localDate(), ...owner.report(localDate()) });
    owner.prices({ id: 'sku', price: 12000, packingCost: 1800 });
    assert.equal(cashier.state().catalog.variants[0].packingCost, undefined);
    assert.equal(owner.state().packingCosts.sku, 1800);
    assert.equal(cashier.receipt(receipt.id).total, 25000);
    owner.refund({ id: receipt.id, reason: 'Rusak', restock: false });
    assert.throws(() => owner.refund({ id: receipt.id, reason: 'Ulang', restock: false }), /sudah/);
    const second = cashier.sell({ ...checkout, request: 'two', expected: 29000 });
    const receiptDay = new Intl.DateTimeFormat('sv-SE').format(new Date(receipt.created));
    assert.equal(cashier.history({ id: receipt.id, date: receiptDay }).rows[0].id, receipt.id);
    assert.deepEqual(cashier.history({ id: receipt.id, date: '2000-01-01' }), { rows: [], hasNext: false });
    assert.throws(() => cashier.history({ date: '2026-02-30' }), /Tanggal/);
    owner.refund({ id: second.id, reason: 'Batal', restock: true });
    assert.equal(cashier.state().availability['jual:sku'], 2);
    assert.deepEqual(owner.closeShift(9900), { expected: 10000, counted: 9900, discrepancy: -100 });
    const report = owner.report(localDate());
    assert.equal(report.refunds.revenue, report.sales.revenue);
    assert.equal(report.sales.cost - report.refunds.cost, 7000);
    const copy = join(directory, 'backup.sqlite');
    await backup(store.db, copy);
    store.db.close();
    store = database.openStore(copy);
    store.authenticate('123456');
    assert.equal(store.commands.cashier.receipt(receipt.id).total, 25000);
    assert.equal(store.commands.owner.state().shifts[0].counted, 9900);
  } finally {
    store.db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

const reference = new URL('../../alma cookies 2026 FINAL new.xlsx', import.meta.url);
test('actual private workbook imports matching prices and weights without inventing inventory', { skip: !existsSync(reference) }, async () => {
  const result = await workbook.inspectWorkbook(reference);
  assert.equal(result.sheets, 27);
  assert.equal(result.catalog.variants.length, 116);
  assert.equal(result.catalog.parcels.length, 33);
  assert.equal(result.recipes.length, 16);
  assert.equal(result.issues.filter(issue => ['#REF!', '#DIV/0!'].includes(issue.message)).length, 40);
  assert.deepEqual(result.catalog.variants.find(item => item.id === 'cookie-7-hexa'), { id: 'cookie-7-hexa', cookieId: 'cookie-7', jarId: 'hexa', grams: 400, price: 97000 });
  assert.equal(result.catalog.parcels.find(item => item.id === 'parcel-1').packagingPrice, 46000);
  const store = database.openStore(':memory:');
  try {
    store.commands.owner.importWorkbook(result);
    const state = store.commands.owner.state();
    assert.deepEqual(state.balances, []);
    const cadbury = state.recipes.find(recipe => recipe.name === 'CADBURY');
    assert.equal(Math.round(cadbury.estimate * 1000 / cadbury.yieldGrams), Math.round(cadbury.cachedCost));
    assert.equal(cadbury.approved, undefined);
    const kacang = state.recipes.find(recipe => recipe.name === 'KCG KARANG');
    assert.equal(kacang.lines[0].source, 'C2');
    assert.ok(Math.abs(kacang.estimate * 1000 / kacang.yieldGrams - kacang.cachedCost) < 5);
    assert.ok(result.issues.some(issue => issue.sheet === 'KCG KARANG' && issue.cell === 'A9'));
  } finally { store.db.close(); }
});
