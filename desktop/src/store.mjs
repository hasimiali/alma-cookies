import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { quote } from '../../fe/src/lib/catalog.ts';

const fail = message => { throw new Error(message); };
const now = () => new Date().toISOString();
const day = () => new Intl.DateTimeFormat('sv-SE').format(new Date());
const integer = (value, min = 0) => Number.isSafeInteger(value) && value >= min && value <= 1e12 ? value : fail('Angka tidak valid.');
const quantity = value => {
  const scaled = Math.round(value * 1000);
  if (typeof value !== 'number' || !Number.isFinite(value) || scaled <= 0 || scaled > 1e12 || Math.abs(scaled / 1000 - value) > 1e-9) fail('Jumlah harus positif, maksimal tiga angka desimal.');
  return scaled;
};
const required = value => typeof value === 'string' && value.trim() && value.length <= 250 ? value.trim() : fail('Isi keterangan yang valid.');
const jarStock = id => `jual:${id}`;
const jarPack = id => `toples:${id}`;
const parcelPack = id => `kemasan:${id}`;
const bulk = id => `kue:${id}`;
const overheadIds = ['bahan-12', 'bahan-13', 'bahan-14'];
const countUnits = ['pcs', 'butir'];
function expiryDate(value) {
  if (value === '') return value;
  const date = new Date(`${value}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== value) fail('Tanggal kedaluwarsa tidak valid.');
  return value;
}

export function openStore(file) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS lots (id INTEGER PRIMARY KEY, sku TEXT NOT NULL, qty INTEGER NOT NULL CHECK(qty >= 0), cost INTEGER NOT NULL CHECK(cost >= 0), expiry TEXT NOT NULL) STRICT;
    CREATE INDEX IF NOT EXISTS lots_sku ON lots(sku, id);
    CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, created TEXT NOT NULL, data TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS shifts (id INTEGER PRIMARY KEY, opened TEXT NOT NULL, opening INTEGER NOT NULL, closed TEXT, counted INTEGER, expected INTEGER) STRICT;
    CREATE UNIQUE INDEX IF NOT EXISTS one_open_shift ON shifts((1)) WHERE closed IS NULL;
    CREATE TABLE IF NOT EXISTS sales (id INTEGER PRIMARY KEY AUTOINCREMENT, request TEXT NOT NULL UNIQUE, created TEXT NOT NULL, shift INTEGER NOT NULL REFERENCES shifts(id), total INTEGER NOT NULL, cash INTEGER NOT NULL, cost INTEGER NOT NULL, lines TEXT NOT NULL, allocations TEXT NOT NULL, reversed TEXT, reason TEXT) STRICT;
    PRAGMA application_id = 1095519553; PRAGMA user_version = 1;`);
  const get = (key, fallback = null) => {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
    return row ? JSON.parse(row.value) : fallback;
  };
  const put = (key, value) => db.prepare('INSERT INTO settings VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, JSON.stringify(value));
  const atomic = work => {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = work();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  };
  const event = (kind, data) => db.prepare('INSERT INTO events(kind, created, data) VALUES (?, ?, ?)').run(kind, now(), JSON.stringify(data));
  const catalog = () => get('catalog', { jars: [], cookies: [], variants: [], parcels: [] });
  const shift = () => db.prepare('SELECT * FROM shifts WHERE closed IS NULL').get() ?? null;
  const saleAvailability = () => Object.fromEntries(db.prepare("SELECT sku, SUM(qty) / 1000 AS qty FROM lots WHERE (sku LIKE 'jual:%' OR sku LIKE 'kemasan:%') AND qty > 0 AND (expiry = '' OR expiry >= ?) GROUP BY sku").all(day()).map(({ sku, qty }) => [sku, qty]));
  const stockItems = () => {
    const c = catalog();
    const name = (items, id) => items.find(item => item.id === id)?.name;
    return [
      ...get('supplies', []).filter(item => !overheadIds.includes(item.id)).map(item => ({ id: item.id, name: item.name, unit: item.unit, group: 'Bahan' })),
      ...c.jars.map(jar => ({ id: jarPack(jar.id), name: jar.name, unit: 'pcs', group: 'Toples kosong' })),
      ...c.parcels.map(parcel => ({ id: parcelPack(parcel.id), name: parcel.name, unit: 'pcs', group: 'Kemasan parcel' })),
      ...c.cookies.map(cookie => ({ id: bulk(cookie.id), name: cookie.name, unit: 'g', group: 'Kue curah' })),
      ...c.variants.map(variant => ({ id: jarStock(variant.id), name: `${name(c.cookies, variant.cookieId)} · ${name(c.jars, variant.jarId)} · ${variant.grams} g`, unit: 'pcs', group: 'Siap jual' })),
    ];
  };
  const addLot = ({ sku, qty, cost, expiry = '' }) => {
    db.prepare('INSERT INTO lots(sku, qty, cost, expiry) VALUES (?, ?, ?, ?)').run(sku, qty, cost, expiry);
  };
  const take = (sku, qty) => {
    let needed = qty;
    const allocations = [];
    const lots = db.prepare("SELECT * FROM lots WHERE sku = ? AND qty > 0 AND (expiry = '' OR expiry >= ?) ORDER BY id").all(sku, day());
    for (const lot of lots) {
      const used = Math.min(needed, lot.qty);
      // Retain the remainder on the lot so the last unit receives any rounding residue.
      const cost = Number(BigInt(lot.cost) * BigInt(used) / BigInt(lot.qty));
      db.prepare('UPDATE lots SET qty = qty - ?, cost = cost - ? WHERE id = ?').run(used, cost, lot.id);
      allocations.push({ sku, qty: used, cost, expiry: lot.expiry });
      needed -= used;
      if (!needed) return allocations;
    }
    fail(`Stok tidak cukup: ${stockItems().find(item => item.id === sku)?.name ?? sku}`);
  };
  const costOf = allocations => allocations.reduce((sum, line) => sum + line.cost, 0);
  const expiryOf = allocations => allocations.map(line => line.expiry).filter(Boolean).sort()[0] ?? '';
  const quotes = selections => {
    if (!Array.isArray(selections) || !selections.length || selections.length > 100) fail('Keranjang tidak valid.');
    const c = catalog();
    return selections.map(selection => quote(c, selection));
  };
  const publicSale = row => row && ({ id: row.id, created: row.created, shift: row.shift, total: row.total, cash: row.cash, lines: JSON.parse(row.lines), reversed: row.reversed, reason: row.reason });
  const getSale = id => db.prepare('SELECT * FROM sales WHERE id = ?').get(integer(id, 1));
  const ownerReady = () => Boolean(get('owner'));
  const authenticate = pin => {
    if (typeof pin !== 'string' || !/^\d{6,12}$/.test(pin)) fail('PIN pemilik harus 6–12 angka.');
    if (!ownerReady()) {
      const salt = randomBytes(16).toString('hex');
      put('owner', { salt, hash: scryptSync(pin, salt, 64).toString('hex') });
      return;
    }
    const { salt, hash } = get('owner');
    if (!timingSafeEqual(scryptSync(pin, salt, 64), Buffer.from(hash, 'hex'))) fail('PIN pemilik salah.');
  };
  const estimates = () => {
    const supplies = new Map(get('supplies', []).map(item => [item.id, item]));
    return get('recipes', []).map(recipe => {
      const complete = recipe.yieldGrams && recipe.lines.length && recipe.lines.every(line => supplies.has(line.itemId) && Number.isFinite(line.qty) && line.qty > 0);
      const estimate = complete ? Math.round(recipe.lines.reduce((sum, line) => sum + line.qty * supplies.get(line.itemId).cost, 0)) : null;
      return { ...recipe, estimate };
    });
  };
  const history = ({ offset = 0, id, date = '' } = {}) => {
    const filters = [];
    const values = [];
    if (id !== undefined) { filters.push('id = ?'); values.push(integer(id, 1)); }
    if (date) { filters.push("date(created, 'localtime') = ?"); values.push(expiryDate(date)); }
    const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
    const rows = db.prepare(`SELECT id, created, total, reversed FROM sales ${where} ORDER BY id DESC LIMIT 101 OFFSET ?`).all(...values, integer(offset));
    return { rows: rows.slice(0, 100), hasNext: rows.length > 100 };
  };
  const commands = {
    cashier: {
      state: () => {
        const { rows, hasNext } = history();
        return { catalog: catalog(), ownerReady: ownerReady(), shift: shift(), availability: saleAvailability(), sales: rows, moreSales: hasNext };
      },
      history,
      receipt: id => publicSale(getSale(id)) ?? fail('Struk tidak ditemukan.'),
      quote: quotes,
      openShift: opening => {
        if (!ownerReady()) fail('Pemilik harus menyiapkan aplikasi terlebih dahulu.');
        if (shift()) fail('Kas sudah dibuka.');
        db.prepare('INSERT INTO shifts(opened, opening) VALUES (?, ?)').run(now(), integer(opening));
      },
      sell: ({ request, selections, cash, expected }) => atomic(() => {
        const key = required(request);
        const existing = db.prepare('SELECT * FROM sales WHERE request = ?').get(key);
        if (existing) return publicSale(existing);
        const current = shift() ?? fail('Buka kas terlebih dahulu.');
        const lines = quotes(selections);
        const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
        if (total !== integer(expected, 1)) fail('Harga berubah. Periksa kembali keranjang.');
        if (integer(cash) < total) fail('Uang tunai kurang.');
        const allocations = [];
        for (const [index, line] of lines.entries()) {
          const selection = selections[index];
          for (const item of line.slots) allocations.push(...take(jarStock(item.id), selection.quantity * 1000));
          if (selection.mode === 'parcel') allocations.push(...take(parcelPack(selection.container), selection.quantity * 1000));
        }
        const created = now();
        const result = db.prepare('INSERT INTO sales(request, created, shift, total, cash, cost, lines, allocations) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(key, created, current.id, total, cash, costOf(allocations), JSON.stringify(lines), JSON.stringify(allocations));
        return publicSale(getSale(result.lastInsertRowid));
      }),
    },
    owner: {
      importWorkbook: data => atomic(() => {
        if (get('imported')) fail('Impor awal sudah disetujui.');
        put('imported', { created: now(), issues: data.issues, sheets: data.sheets });
        put('catalog', data.catalog);
        put('supplies', data.supplies);
        put('recipes', data.recipes);
        event('Impor Excel', { variants: data.catalog.variants.length, parcels: data.catalog.parcels.length });
      }),
      state: () => ({
        ...commands.cashier.state(), imported: get('imported'), supplies: get('supplies', []), recipes: estimates(), packingCosts: get('packingCosts', {}),
        today: { date: day(), ...commands.owner.report(day()) },
        items: stockItems(),
        balances: db.prepare("SELECT sku, SUM(qty) / 1000.0 AS qty, SUM(CASE WHEN expiry <> '' AND expiry < ? THEN qty ELSE 0 END) / 1000.0 AS expired FROM lots WHERE qty > 0 GROUP BY sku").all(day()),
        events: db.prepare('SELECT * FROM events ORDER BY id DESC LIMIT 100').all().map(row => ({ ...row, data: JSON.parse(row.data) })),
        shifts: db.prepare('SELECT * FROM shifts ORDER BY id DESC LIMIT 100').all(),
      }),
      report: date => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail('Tanggal tidak valid.');
        const sales = db.prepare("SELECT COUNT(*) AS count, COALESCE(SUM(total),0) AS revenue, COALESCE(SUM(cost),0) AS cost FROM sales WHERE date(created, 'localtime') = ?").get(date);
        const refunds = db.prepare("SELECT COUNT(*) AS count, COALESCE(SUM(json_extract(data,'$.total')),0) AS revenue, COALESCE(SUM(json_extract(data,'$.costReversed')),0) AS cost FROM events WHERE kind = 'Pengembalian tunai' AND date(created, 'localtime') = ?").get(date);
        return { sales, refunds };
      },
      supply: ({ id, unit, cost }) => atomic(() => {
        const supplies = get('supplies', []);
        const item = supplies.find(supply => supply.id === id) ?? fail('Bahan tidak ditemukan.');
        if (item.unit && item.unit !== unit && (db.prepare('SELECT 1 FROM lots WHERE sku = ? LIMIT 1').get(id) || get('recipes', []).some(recipe => recipe.approved && recipe.lines.some(line => line.itemId === id)))) fail('Satuan telah digunakan di stok atau resep aktif.');
        item.unit = required(unit);
        item.cost = integer(cost, 1);
        put('supplies', supplies);
        event('Harga bahan', { id, unit, cost });
      }),
      addSupply: ({ name, unit, cost }) => atomic(() => {
        const supplies = get('supplies', []);
        const item = { id: randomUUID(), name: required(name), unit: required(unit), cost: integer(cost, 1) };
        supplies.push(item);
        put('supplies', supplies);
        event('Bahan baru', item);
      }),
      prices: ({ id, price, packingCost }) => atomic(() => {
        const c = catalog();
        const variant = c.variants.find(item => item.id === id);
        const parcel = c.parcels.find(item => item.id === id);
        if (variant) {
          variant.price = integer(price, 1);
          const costs = get('packingCosts', {});
          costs[id] = packingCost == null ? null : integer(packingCost);
          put('packingCosts', costs);
        }
        else if (parcel) parcel.packagingPrice = integer(price, 1);
        else fail('Produk tidak ditemukan.');
        put('catalog', c);
        event('Harga jual', { id, price, packingCost });
      }),
      recipe: input => atomic(() => {
        const recipes = get('recipes', []);
        const current = input.id ? recipes.find(recipe => recipe.id === input.id) ?? fail('Resep tidak ditemukan.') : { id: randomUUID(), notes: [], cachedCost: null };
        if (!catalog().cookies.some(cookie => cookie.id === input.cookieId)) fail('Pilih produk resep.');
        if (!Array.isArray(input.lines) || !input.lines.length || input.lines.length > 200) fail('Isi bahan resep.');
        const supplies = get('supplies', []);
        const lines = input.lines.map(line => {
          const supply = supplies.find(item => item.id === line.itemId);
          if (!supply || (!line.overhead && (!supply.unit || overheadIds.includes(supply.id)))) fail('Konfirmasi bahan dan satuannya.');
          const qty = !line.overhead && countUnits.includes(supply.unit) ? integer(line.qty, 1) : quantity(line.qty) / 1000;
          return { label: required(line.label), itemId: supply.id, qty, overhead: Boolean(line.overhead) };
        });
        if (!lines.some(line => !line.overhead)) fail('Resep harus memiliki bahan yang dikonsumsi.');
        Object.assign(current, { name: required(input.name), cookieId: input.cookieId, yieldGrams: integer(input.yieldGrams, 1), lines, approved: true });
        if (!input.id) recipes.push(current);
        put('recipes', recipes);
        event('Resep disetujui', { ...current });
      }),
      receive: ({ sku, qty, cost, expiry, note }) => atomic(() => {
        const item = stockItems().find(item => item.id === sku) ?? fail('Barang tidak ditemukan.');
        if (!item.unit) fail('Konfirmasi satuan barang.');
        const qtyScaled = countUnits.includes(item.unit) ? quantity(integer(qty, 1)) : quantity(qty);
        addLot({ sku, qty: qtyScaled, cost: integer(cost), expiry: expiryDate(expiry) });
        event('Stok masuk', { sku, qty, cost, expiry, note: required(note) });
      }),
      produce: ({ id, batches, yieldGrams, overhead, expiry }) => atomic(() => {
        const recipe = estimates().find(recipe => recipe.id === id && recipe.approved) ?? fail('Resep belum disetujui.');
        integer(batches, 1);
        integer(yieldGrams, 1);
        expiryDate(expiry);
        const allocations = recipe.lines.filter(line => !line.overhead).flatMap(line => take(line.itemId, quantity(line.qty * batches)));
        const cost = integer(costOf(allocations) + integer(overhead));
        addLot({ sku: bulk(recipe.cookieId), qty: quantity(yieldGrams), cost, expiry });
        event('Produksi', { recipe, batches, yieldGrams, overhead, expiry, cost, allocations });
      }),
      pack: ({ id, count }) => atomic(() => {
        const variant = catalog().variants.find(item => item.id === id) ?? fail('Produk tidak ditemukan.');
        integer(count, 1);
        const allocations = [...take(bulk(variant.cookieId), quantity(count * variant.grams)), ...take(jarPack(variant.jarId), quantity(count))];
        const cost = costOf(allocations);
        addLot({ sku: jarStock(id), qty: count * 1000, cost, expiry: expiryOf(allocations) });
        event('Pengemasan', { id, count, cost, allocations });
      }),
      refund: ({ id, reason, restock }) => atomic(() => {
        const current = shift() ?? fail('Buka kas sebelum mencatat pengembalian tunai.');
        const sale = getSale(id) ?? fail('Struk tidak ditemukan.');
        if (sale.reversed) fail('Penjualan sudah dikembalikan.');
        const date = now();
        db.prepare('UPDATE sales SET reversed = ?, reason = ? WHERE id = ?').run(date, required(reason), id);
        if (restock) JSON.parse(sale.allocations).forEach(addLot);
        event('Pengembalian tunai', { id, shift: current.id, total: sale.total, costReversed: restock ? sale.cost : 0, restock, reason });
      }),
      closeShift: counted => atomic(() => {
        const current = shift() ?? fail('Tidak ada kas terbuka.');
        const receipts = db.prepare('SELECT COALESCE(SUM(total),0) AS total FROM sales WHERE shift = ?').get(current.id).total;
        const refunds = db.prepare("SELECT COALESCE(SUM(json_extract(data,'$.total')),0) AS total FROM events WHERE kind = 'Pengembalian tunai' AND json_extract(data,'$.shift') = ?").get(current.id).total;
        const expected = current.opening + receipts - refunds;
        db.prepare('UPDATE shifts SET closed = ?, expected = ?, counted = ? WHERE id = ?').run(now(), expected, integer(counted), current.id);
        return { expected, counted, discrepancy: counted - expected };
      }),
    },
  };
  return { db, authenticate, commands };
}
