import React, { cloneElement, useEffect, useId, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { quote, rupiah } from '../../fe/src/lib/catalog.ts';

const dateText = date => new Date(date).toLocaleString('id-ID');
const today = () => new Intl.DateTimeFormat('sv-SE').format(new Date());
const currency = value => value == null ? '—' : rupiah(value);
async function command(action, input) {
  const response = await window.alma.command(action, input);
  if (response.error) throw new Error(response.error);
  return response.result;
}

function Field({ label, children }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label>{cloneElement(children, { id })}</div>;
}
function NumberInput({ name, min = 0, step = 1, ...props }) {
  return <input type="number" name={name} min={min} step={step} required {...props} />;
}
function Form({ label, onSubmit, children, disabled = false }) {
  return <form onSubmit={event => {
    event.preventDefault();
    onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
  }}>
    <fieldset disabled={disabled}>{children}<button className="primary">{label}</button></fieldset>
  </form>;
}
function Options({ items, placeholder = 'Pilih…' }) {
  return <><option value="">{placeholder}</option>{items.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</>;
}
function Panel({ title, children, className = '', id }) {
  return <section id={id} tabIndex={id ? -1 : undefined} className={`panel ${className}`}><h2>{title}</h2>{children}</section>;
}
function Table({ headings, rows }) {
  return <div className="table-scroll" tabIndex={0} role="region" aria-label={headings.join(', ')}><table>
    <thead><tr>{headings.map(heading => <th scope="col" key={heading}>{heading}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map(({ id, cells }) => <tr key={id}>{cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>) : <tr><td colSpan={headings.length}>Belum ada data.</td></tr>}</tbody>
  </table></div>;
}

function ReceiptActions({ receipt, print, busy }) {
  return <div className="receipt" aria-live="polite">
    <strong>Struk #{receipt.id} · {rupiah(receipt.total)}</strong>
    {receipt.reversed && <p className="badge">Dikembalikan</p>}
    <p>Tunai {rupiah(receipt.cash)} · Kembalian {rupiah(receipt.cash - receipt.total)}</p>
    <ul className="receipt-items">{receipt.lines.map((line, index) => <li key={index}>{line.name} · {line.slots.map(slot => slot.cookie).join(', ')} · {rupiah(line.subtotal)}</li>)}</ul>
    <div className="actions">
      <button disabled={busy} onClick={() => print(receipt.id, 'print')}>Cetak thermal</button>
      <button disabled={busy} onClick={() => print(receipt.id, 'pdf')}>Simpan PDF</button>
    </div>
  </div>;
}

function JarPicker({ catalog, availability, busy, add }) {
  const [search, setSearch] = useState('');
  const [availableOnly, setAvailableOnly] = useState(true);
  const names = new Map(catalog.cookies.map(cookie => [cookie.id, cookie.name]));
  const jars = new Map(catalog.jars.map(jar => [jar.id, jar.name]));
  const products = catalog.variants.map(variant => ({
    ...variant, cookie: names.get(variant.cookieId), jar: jars.get(variant.jarId), stock: availability[`jual:${variant.id}`] ?? 0,
  })).filter(item => (!availableOnly || item.stock > 0) && `${item.cookie} ${item.jar} ${item.grams} g`.toLowerCase().includes(search.trim().toLowerCase()));
  return <>
    <Field label="Cari toples siap jual"><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Nama kue, toples, atau berat" /></Field>
    <Field label="Hanya yang tersedia"><input type="checkbox" checked={availableOnly} onChange={event => setAvailableOnly(event.target.checked)} /></Field>
    {products.length ? <ul className="jar-picker" aria-label="Hasil pencarian toples">{products.map(item => <li key={item.id}>
      <div><strong>{item.cookie}</strong><p>{item.jar} · {item.grams} g · Stok {item.stock}</p></div>
      <button type="button" aria-label={`Tambah ${item.cookie} ${item.jar}`} disabled={busy || !item.stock} onClick={() => add({ mode: 'jar', container: item.jarId, cookies: [item.cookieId], quantity: 1 })}>{rupiah(item.price)} <span aria-hidden="true">+</span></button>
    </li>)}</ul> : <p className="empty">Tidak ada toples yang cocok.</p>}
  </>;
}

function Cashier({ state, run, busy, page, navigate }) {
  const { catalog, shift } = state;
  const [mode, setMode] = useState('jar');
  const [container, setContainer] = useState('');
  const [cookies, setCookies] = useState([]);
  const [cart, setCart] = useState([]);
  const [cash, setCash] = useState('');
  const [search, setSearch] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [request, setRequest] = useState(() => crypto.randomUUID());
  const parcel = catalog.parcels.find(item => item.id === container);
  const jarIds = parcel?.jars ?? [];
  let lines = [];
  let cartError = '';
  try { lines = cart.map(item => quote(catalog, item)); } catch (error) { cartError = error.message; }
  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
  const needed = new Map();
  const countStock = (sku, name, quantity) => needed.set(sku, { name, quantity: (needed.get(sku)?.quantity ?? 0) + quantity });
  lines.forEach((line, index) => {
    const selection = cart[index];
    line.slots.forEach(slot => countStock(`jual:${slot.id}`, `${slot.cookie} · ${slot.jar}`, selection.quantity));
    if (selection.mode === 'parcel') countStock(`kemasan:${selection.container}`, line.name, selection.quantity);
  });
  const shortages = [...needed].flatMap(([sku, item]) => {
    const available = state.availability[sku] ?? 0;
    return available < item.quantity ? [`${item.name}: perlu ${item.quantity}, tersedia ${available}`] : [];
  });
  const paymentBlocked = busy || !shift || !cart.length || Boolean(cartError) || shortages.length > 0;
  const resetSelection = (nextMode, id) => { setMode(nextMode); setContainer(id); setCookies([]); setSearch(''); };
  const changeCart = value => { setCart(value); setRequest(crypto.randomUUID()); };
  const updateQuantity = (index, quantity) => changeCart(cart.map((entry, position) => position === index ? { ...entry, quantity } : entry));
  const add = selection => {
    try {
      quote(catalog, selection);
      const index = cart.findIndex(item => item.mode === selection.mode && item.container === selection.container && item.cookies.every((cookie, slot) => cookie === selection.cookies[slot]) && item.cookies.length === selection.cookies.length);
      if (index === -1) {
        if (cart.length >= 100) throw new Error('Keranjang maksimal 100 baris.');
        changeCart([...cart, selection]);
      } else {
        const combined = { ...selection, quantity: cart[index].quantity + selection.quantity };
        quote(catalog, combined);
        updateQuantity(index, combined.quantity);
      }
    } catch (error) { run(null, error.message); }
  };
  const print = (id, format) => run(format, id, format === 'pdf' ? 'PDF disimpan.' : 'Struk dikirim ke printer.');
  return <>
    <div hidden={page !== 'Kasir'}>
    <PageTitle eyebrow="PENJUALAN" title="Kasir" description="Pilih produk dan selesaikan pembayaran tunai.">
      <span className={`badge ${shift ? 'positive' : ''}`}>{shift ? `Kas #${shift.id} terbuka` : 'Kas ditutup'}</span>
    </PageTitle>
    {!catalog.variants.length && <p className="notice">Pemilik perlu mengimpor katalog sebelum transaksi pertama.</p>}
    {!shift && state.ownerReady && <Panel title="Buka kas"><Form label="Buka kas" disabled={busy} onSubmit={data => run('cashier.openShift', Number(data.opening), 'Kas dibuka.')}><Field label="Modal tunai (Rp)"><NumberInput name="opening" defaultValue={0} /></Field></Form></Panel>}
    <div className="split checkout-layout">
      <Panel title="Pilih produk">
        <Field label="Jenis"><select value={mode} onChange={event => resetSelection(event.target.value, '')}><option value="jar">Toples</option><option value="parcel">Parcel</option></select></Field>
        {mode === 'jar' ? <JarPicker catalog={catalog} availability={state.availability} busy={busy} add={add} /> :
        <Form label="Tambah ke keranjang" disabled={busy || !catalog.variants.length} onSubmit={data => add({ mode, container, cookies: jarIds.map((_, i) => cookies[i] ?? ''), quantity: Number(data.count) })}>
          <Field label="Kemasan parcel"><select required value={container} onChange={event => resetSelection(mode, event.target.value)}><Options items={catalog.parcels} /></select></Field>
          {jarIds.length > 0 && <Field label="Cari kue"><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Nama kue" /></Field>}
          {jarIds.map((jarId, index) => <Field key={`${container}-${index}`} label={`Isi toples ${index + 1}`}><select required value={cookies[index] ?? ''} onChange={event => {
            const next = [...cookies]; next[index] = event.target.value; setCookies(next);
          }}><Options items={catalog.variants.filter(item => item.jarId === jarId).map(item => ({ id: item.cookieId, name: `${catalog.cookies.find(cookie => cookie.id === item.cookieId).name} · ${item.grams} g · ${rupiah(item.price)} · Stok ${state.availability[`jual:${item.id}`] ?? 0}` })).filter(item => item.id === cookies[index] || item.name.toLowerCase().includes(search.toLowerCase()))} /></select></Field>)}
          {mode === 'parcel' && parcel && <p>Kemasan per parcel: {rupiah(parcel.packagingPrice)} · Stok {state.availability[`kemasan:${container}`] ?? 0}</p>}
          <Field label="Jumlah"><NumberInput name="count" defaultValue={1} min={1} max={99} /></Field>
        </Form>}
      </Panel>
      <Panel title="Keranjang & pembayaran" className="checkout-panel">
        {!cart.length && <p className="empty">Keranjang kosong. Tambahkan toples atau parcel untuk memulai.</p>}
        {cartError && <p role="alert">{cartError}</p>}
        {cart.length > 0 && <div className="cart-items" tabIndex={0} role="region" aria-label="Isi keranjang">{cart.map((item, index) => <div className="cart-line" key={index}>
          <div><strong>{item.quantity} × {lines[index]?.name ?? item.container}</strong><p>{lines[index]?.slots.map(slot => slot.cookie).join(', ')}</p>{currency(lines[index]?.subtotal)}</div>
          <div className="actions cart-controls">
            <button type="button" aria-label={`Kurangi jumlah baris ${index + 1}`} disabled={busy || item.quantity <= 1} onClick={() => updateQuantity(index, item.quantity - 1)}>−</button>
            <button type="button" aria-label={`Tambah jumlah baris ${index + 1}`} disabled={busy || item.quantity >= 99} onClick={() => updateQuantity(index, item.quantity + 1)}>+</button>
            <button type="button" onClick={() => changeCart(cart.filter((_, i) => i !== index))} disabled={busy}>Hapus</button>
          </div>
        </div>)}</div>}
        {shortages.length > 0 && <div className="error" role="alert"><strong>Stok tidak cukup</strong><ul>{shortages.map(message => <li key={message}>{message}</li>)}</ul></div>}
        <div className="checkout-total"><span>Total pembayaran</span><strong className="total">{rupiah(total)}</strong></div>
        <Form label="Selesaikan pembayaran tunai" disabled={paymentBlocked} onSubmit={() => run('cashier.sell', { request, selections: cart, expected: total, cash: Number(cash) }, 'Pembayaran disimpan.').then(result => {
          if (result) { setReceipt(result); changeCart([]); setCash(''); }
        })}>
          <Field label="Uang diterima (Rp)"><NumberInput name="cash" min={total} value={cash} onChange={event => setCash(event.target.value)} /></Field>
          <button type="button" disabled={paymentBlocked} onClick={() => setCash(String(total))}>Uang pas</button>
          <p>Kembalian: <strong>{cash && Number(cash) >= total ? rupiah(Number(cash) - total) : '—'}</strong></p>
        </Form>
        {receipt && <ReceiptActions receipt={receipt} print={print} busy={busy} />}
      </Panel>
    </div>
    </div>
    {page === 'Riwayat Struk' && <ReceiptHistory state={state} run={run} busy={busy} print={print} navigate={navigate} />}
  </>;
}

function ReceiptHistory({ state, run, busy, print, navigate }) {
  const [receipt, setReceipt] = useState(null);
  const [history, setHistory] = useState(null);
  const [offset, setOffset] = useState(0);
  const [filters, setFilters] = useState({});
  const searchForm = useRef(null);
  const rows = history?.rows ?? state.sales;
  const load = async (next, search = filters) => {
    const result = await run('cashier.history', { ...search, offset: next });
    if (result !== false) { setHistory(result); setFilters(search); setOffset(next); setReceipt(null); }
  };
  return <>
    <PageTitle eyebrow="PENJUALAN" title="Riwayat Struk" description="Temukan dan cetak ulang transaksi yang sudah disimpan.">
      <button className="primary" onClick={() => navigate('Kasir')} disabled={busy}>Kembali ke kasir</button>
    </PageTitle>
    {receipt && <Panel title="Struk terpilih"><ReceiptActions receipt={receipt} print={print} busy={busy} /></Panel>}
    <Panel title="Daftar transaksi">
      <div ref={searchForm}>
        <Form label="Cari struk" disabled={busy} onSubmit={data => load(0, { id: data.id ? Number(data.id) : undefined, date: data.date })}>
          <Field label="Nomor struk"><NumberInput name="id" min={1} max={1e12} required={false} /></Field>
          <Field label="Tanggal transaksi"><input type="date" name="date" /></Field>
          <button type="button" disabled={busy} onClick={() => { searchForm.current.querySelector('form').reset(); load(0, {}); }}>Reset pencarian</button>
        </Form>
      </div>
      <Table headings={['Struk', 'Tanggal', 'Total', 'Status', 'Aksi']} rows={rows.map(sale => ({ id: sale.id, cells: [
        `#${sale.id}`, dateText(sale.created), rupiah(sale.total), <span className={`badge ${sale.reversed ? '' : 'positive'}`}>{sale.reversed ? 'Dikembalikan' : 'Lunas'}</span>,
        <button disabled={busy} onClick={() => run('cashier.receipt', sale.id).then(result => { if (result) setReceipt(result); })}>Pilih struk</button>,
      ] }))} />
      <div className="actions"><button disabled={busy || !offset} onClick={() => load(offset - 100)}>Sebelumnya</button><button disabled={busy || !(history?.hasNext ?? state.moreSales)} onClick={() => load(offset + 100)}>Berikutnya</button></div>
    </Panel>
  </>;
}

function Import({ state, run, busy }) {
  const [preview, setPreview] = useState(null);
  const catalog = preview?.catalog;
  const issues = preview?.issues ?? state.imported?.issues;
  const omitted = issues?.filter(issue => /tidak diimpor|belum tersedia sebagai SKU/.test(issue.message)) ?? [];
  const review = issues?.filter(issue => !omitted.includes(issue)) ?? [];
  return <Panel title="Impor workbook Alma 2026">
    <p>Harga final, netto, dan kemasan dibandingkan dengan aturan katalog Alma. Harga draft, stok fisik, serta harga pembelian kemasan tidak diisi dari harga jual Excel.</p>
    {!state.imported && <button disabled={busy} onClick={() => run('owner.preview').then(result => setPreview(result ?? null))}>Pilih workbook .xlsx</button>}
    {state.imported && <p className="notice">Impor awal disetujui {dateText(state.imported.created)}.</p>}
    {preview && !state.imported && <>
      <div className="import-summary">
        <div><small>PRATINJAU SIAP</small><p><strong>{catalog.variants.length} SKU toples · {catalog.parcels.length} parcel</strong></p><p>{preview.sheets} sheet · {preview.supplies.length} harga acuan · {preview.recipes.length} draft resep</p></div>
        <button className="primary" disabled={busy} onClick={() => run('owner.importWorkbook', undefined, 'Impor awal disimpan.')}>Setujui impor awal</button>
      </div>
      <p>Data yang lolos dapat disimpan. Resep tetap berupa draft sampai ditinjau pemilik.</p>
      <details><summary>Pratinjau harga jual dan netto</summary><Table headings={['Kue', 'Toples', 'Netto', 'Harga']} rows={catalog.variants.map(item => ({ id: item.id, cells: [catalog.cookies.find(cookie => cookie.id === item.cookieId).name, catalog.jars.find(jar => jar.id === item.jarId).name, `${item.grams} g`, rupiah(item.price)] }))} /><Table headings={['Parcel', 'Harga kemasan']} rows={catalog.parcels.map(item => ({ id: item.id, cells: [item.name, rupiah(item.packagingPrice)] }))} /></details>
    </>}
    {[[omitted, 'entri dilewati'], [review, 'catatan untuk ditinjau']].map(([entries, label]) => entries.length > 0 && <details key={label}><summary>{entries.length} {label}</summary><Table headings={['Sheet', 'Sel', 'Catatan']} rows={entries.map((issue, id) => ({ id, cells: [issue.sheet, issue.cell, issue.message] }))} /></details>)}
  </Panel>;
}

function Stock({ state, run, busy }) {
  const [sku, setSku] = useState('');
  const [search, setSearch] = useState('');
  const items = state.items.map(item => ({ ...item, name: `${item.group} · ${item.name}${item.unit ? ` (${item.unit})` : ''}` }));
  const unit = items.find(item => item.id === sku)?.unit;
  const balances = new Map(state.balances.map(item => [item.sku, item]));
  return <div className="split">
    <Panel title="Stok masuk"><p>Masukkan hasil hitung fisik atau pembelian. Total biaya untuk seluruh jumlah pada lot ini.</p><Form label="Simpan stok masuk" disabled={busy} onSubmit={data => run('owner.receive', { ...data, qty: Number(data.qty), cost: Number(data.cost) }, 'Stok masuk disimpan.')}>
      <Field label="Barang"><select name="sku" required value={sku} onChange={event => setSku(event.target.value)}><Options items={items.filter(item => item.unit)} /></select></Field>
      <Field label={`Jumlah ${unit ?? ''}`}><NumberInput name="qty" min={unit === 'pcs' || unit === 'butir' ? 1 : 0.001} step={unit === 'pcs' || unit === 'butir' ? 1 : 0.001} /></Field>
      <Field label="Total biaya lot (Rp)"><NumberInput name="cost" /></Field>
      <Field label="Kedaluwarsa (opsional)"><input name="expiry" type="date" /></Field>
      <Field label="Referensi / alasan"><input name="note" required maxLength={250} placeholder="Stok awal atau nomor nota" /></Field>
    </Form></Panel>
    <Panel title="Saldo stok"><Field label="Cari barang"><input value={search} onChange={event => setSearch(event.target.value)} /></Field><Table headings={['Barang', 'Tersedia', 'Kedaluwarsa']} rows={items.filter(item => item.name.toLowerCase().includes(search.toLowerCase())).map(item => {
      const balance = balances.get(item.id);
      return { id: item.id, cells: [item.name, Math.round(((balance?.qty ?? 0) - (balance?.expired ?? 0)) * 1000) / 1000, balance?.expired ?? 0] };
    })} /></Panel>
  </div>;
}

function Pricing({ state, run, busy }) {
  const [supplyId, setSupplyId] = useState('');
  const [priceId, setPriceId] = useState('');
  const supply = state.supplies.find(item => item.id === supplyId);
  const c = state.catalog;
  const variants = c.variants.map(v => ({ id: v.id, name: `${c.cookies.find(item => item.id === v.cookieId).name} · ${c.jars.find(item => item.id === v.jarId).name}`, price: v.price }));
  const prices = [...variants, ...c.parcels.map(p => ({ ...p, price: p.packagingPrice }))];
  const choice = prices.find(item => item.id === priceId);
  const variant = c.variants.find(item => item.id === priceId);
  const estimates = state.recipes.filter(item => item.approved && item.cookieId === variant?.cookieId && item.estimate != null);
  const packingCost = state.packingCosts[priceId];
  return <div className="split">
    <Panel title="Harga acuan dan satuan"><Form key={supplyId} label="Simpan harga acuan" disabled={busy} onSubmit={data => run('owner.supply', { id: supplyId, unit: data.unit, cost: Number(data.cost) }, 'Harga acuan disimpan.')}>
      <Field label="Bahan / overhead"><select required value={supplyId} onChange={event => setSupplyId(event.target.value)}><Options items={state.supplies} /></select></Field>
      <Field label="Satuan per harga"><input name="unit" required maxLength={20} defaultValue={supply?.unit} placeholder="Contoh: kg, butir, kemasan" /></Field>
      <Field label="Harga per satuan (Rp)"><NumberInput name="cost" min={1} defaultValue={supply?.cost} /></Field>
    </Form></Panel>
    <Panel title="Harga jual dan estimasi HPP"><Form key={priceId} label="Simpan harga jual" disabled={busy} onSubmit={data => run('owner.prices', { id: priceId, price: Number(data.price), packingCost: data.packingCost ? Number(data.packingCost) : null }, 'Harga jual disimpan.')}>
      <Field label="SKU / kemasan parcel"><select required value={priceId} onChange={event => setPriceId(event.target.value)}><Options items={prices} /></select></Field>
      <Field label="Harga (Rp)"><NumberInput name="price" min={1} defaultValue={choice?.price} /></Field>
      {variant && <Field label="Estimasi biaya kemasan per toples (Rp)"><input type="number" name="packingCost" min={0} step={1} defaultValue={packingCost ?? ''} /></Field>}
    </Form>{variant && <p>Estimasi HPP: {packingCost == null || !estimates.length ? 'lengkapi biaya kemasan dan resep terlebih dahulu.' : estimates.map(recipe => `${recipe.name}: ${rupiah(Math.round(recipe.estimate * variant.grams / recipe.yieldGrams) + packingCost)}`).join(' · ')}</p>}</Panel>
    <Panel title="Bahan baru"><Form label="Simpan bahan baru" disabled={busy} onSubmit={data => run('owner.addSupply', { ...data, cost: Number(data.cost) }, 'Bahan baru disimpan.')}>
      <Field label="Nama bahan"><input name="name" required maxLength={250} /></Field>
      <Field label="Satuan"><input name="unit" required maxLength={20} /></Field>
      <Field label="Harga acuan (Rp)"><NumberInput name="cost" min={1} /></Field>
    </Form></Panel>
  </div>;
}

function Recipes({ state, run, busy }) {
  const [selected, setSelected] = useState('');
  const recipe = selected === 'new' ? { name: '', lines: [], cookieId: '', notes: [] } : state.recipes.find(item => item.id === selected);
  return <Panel title="Resep dan HPP"><Field label="Pilih resep"><select value={selected} onChange={event => setSelected(event.target.value)}><Options items={[{ id: 'new', name: 'Tambah resep baru' }, ...state.recipes.map(item => ({ ...item, name: `${item.name}${item.approved ? '' : ' (draft)'}` }))]} /></select></Field>
    {recipe && <RecipeEditor key={selected} recipe={recipe} state={state} run={run} busy={busy} />}
  </Panel>;
}
function RecipeEditor({ recipe, state, run, busy }) {
  const [lines, setLines] = useState(recipe.lines);
  const [cookieId, setCookie] = useState(recipe.cookieId);
  const [yieldGrams, setYield] = useState(recipe.yieldGrams ?? '');
  const supplies = new Map(state.supplies.map(item => [item.id, item]));
  const estimate = lines.every(line => supplies.has(line.itemId) && line.qty > 0) ? Math.round(lines.reduce((sum, line) => sum + line.qty * supplies.get(line.itemId).cost, 0)) : null;
  const update = (index, changes) => setLines(lines.map((line, i) => i === index ? { ...line, ...changes } : line));
  return <>
    <p>Status: <strong>{recipe.approved ? 'Disetujui' : 'Draft Excel'}</strong>. Konfirmasi produk, satuan, catatan resep dan hasil sebelum mengaktifkan produksi.</p>
    {recipe.notes.length > 0 && <details><summary>Catatan dari workbook</summary><ul>{recipe.notes.map((note, index) => <li key={index}>{note}</li>)}</ul></details>}
    <Form label="Simpan dan setujui resep" disabled={busy} onSubmit={data => run('owner.recipe', { id: recipe.id, name: data.name, cookieId, yieldGrams: Number(yieldGrams), lines }, 'Resep disetujui.').then(result => { if (!recipe.id && result !== false) setLines([]); })}>
      <Field label="Nama resep"><input name="name" required maxLength={250} defaultValue={recipe.name} /></Field>
      <Field label="Produk hasil"><select required value={cookieId} onChange={event => setCookie(event.target.value)}><Options items={state.catalog.cookies} /></select></Field>
      <Field label="Perkiraan hasil per batch (g)"><NumberInput name="yield" min={1} value={yieldGrams} onChange={event => setYield(event.target.value)} /></Field>
      <Table headings={['Baris resep', 'Bahan acuan', 'Jumlah', 'Overhead', 'Aksi']} rows={lines.map((line, index) => ({ id: index, cells: [
        <input aria-label={`Nama baris ${index + 1}`} required maxLength={250} value={line.label} onChange={event => update(index, { label: event.target.value })} />,
        <select aria-label={`Bahan baris ${index + 1}`} required value={line.itemId} onChange={event => update(index, { itemId: event.target.value })}><Options items={state.supplies.map(item => ({ ...item, name: `${item.name} · ${item.unit || 'satuan belum diisi'}` }))} /></select>,
        <NumberInput aria-label={`Jumlah baris ${index + 1}`} min={0.001} step={0.001} value={line.qty ?? ''} onChange={event => update(index, { qty: event.target.valueAsNumber })} />,
        <input aria-label={`Overhead baris ${index + 1}`} type="checkbox" checked={line.overhead} onChange={event => update(index, { overhead: event.target.checked })} />,
        <button type="button" onClick={() => setLines(lines.filter((_, i) => i !== index))}>Hapus</button>,
      ] }))} />
      <button type="button" onClick={() => setLines([...lines, { label: '', itemId: '', qty: 1, overhead: false }])}>Tambah baris resep</button>
      <p>Estimasi batch: <strong>{currency(estimate)}</strong> · HPP/kg: <strong>{currency(estimate != null && yieldGrams > 0 ? Math.round(estimate * 1000 / yieldGrams) : null)}</strong> · Acuan Excel/kg: {currency(recipe.cachedCost == null ? null : Math.round(recipe.cachedCost))}</p>
    </Form>
  </>;
}

function Production({ state, run, busy }) {
  return <div className="split">
    <Panel title="Produksi kue"><Form label="Catat produksi" disabled={busy} onSubmit={data => run('owner.produce', { ...data, batches: Number(data.batches), yieldGrams: Number(data.yieldGrams), overhead: Number(data.overhead) }, 'Produksi disimpan.')}>
      <Field label="Resep disetujui"><select name="id" required><Options items={state.recipes.filter(item => item.approved)} /></select></Field>
      <Field label="Jumlah batch"><NumberInput name="batches" min={1} defaultValue={1} /></Field>
      <Field label="Hasil aktual (g)"><NumberInput name="yieldGrams" min={1} /></Field>
      <Field label="Total overhead aktual (Rp)"><NumberInput name="overhead" /></Field>
      <Field label="Kedaluwarsa (opsional)"><input type="date" name="expiry" /></Field>
    </Form></Panel>
    <Panel title="Pengemasan toples"><Form label="Catat pengemasan" disabled={busy} onSubmit={data => run('owner.pack', { id: data.id, count: Number(data.count) }, 'Pengemasan disimpan.')}>
      <Field label="SKU hasil"><select name="id" required><Options items={state.items.filter(item => item.group === 'Siap jual').map(item => ({ ...item, id: item.id.slice(5) }))} /></select></Field>
      <Field label="Jumlah toples"><NumberInput name="count" min={1} /></Field>
    </Form></Panel>
  </div>;
}

function Reports({ state, run, busy }) {
  const [report, setReport] = useState(null);
  const [close, setClose] = useState(null);
  return <>
    <div className="split">
      <Panel title="Penjualan harian"><Form label="Lihat laporan" disabled={busy} onSubmit={data => run('owner.report', data.date).then(result => { if (result) setReport({ ...result, date: data.date }); })}><Field label="Tanggal"><input type="date" name="date" required defaultValue={today()} /></Field></Form>
      {report && <><p>{report.date} · {report.sales.count} transaksi · {report.refunds.count} pengembalian</p><p>Penjualan {rupiah(report.sales.revenue)} · Tunai dikembalikan {rupiah(report.refunds.revenue)}</p><p>Penjualan bersih: {rupiah(report.sales.revenue - report.refunds.revenue)} · HPP bersih: {rupiah(report.sales.cost - report.refunds.cost)}</p><p>Margin kotor: {rupiah(report.sales.revenue - report.refunds.revenue - report.sales.cost + report.refunds.cost)}</p></>}
      </Panel>
      <Panel title="Tutup kas" id="tutup-kas"><Form label="Tutup kas" disabled={busy || !state.shift} onSubmit={data => run('owner.closeShift', Number(data.counted), 'Kas ditutup.').then(result => { if (result) setClose(result); })}><Field label="Tunai hasil hitung (Rp)"><NumberInput name="counted" /></Field></Form>{close && <p>Seharusnya {rupiah(close.expected)} · Dihitung {rupiah(close.counted)} · Selisih {rupiah(close.discrepancy)}</p>}</Panel>
    </div>
    <Panel title="Pengembalian penuh"><p>Masukkan nomor struk dan kembalikan uang tunai sebesar total struk. Kembalikan stok hanya jika seluruh barang masih layak dijual.</p><Form label="Catat pengembalian tunai" disabled={busy || !state.shift} onSubmit={data => {
      if (window.confirm(`Catat pengembalian penuh untuk struk #${data.id}?`)) run('owner.refund', { id: Number(data.id), reason: data.reason, restock: data.restock === 'on' }, 'Pengembalian disimpan.').then(result => { if (result !== false) setReport(null); });
    }}><Field label="Nomor struk"><NumberInput name="id" min={1} /></Field><Field label="Alasan"><input name="reason" required maxLength={250} /></Field><Field label="Masukkan kembali semua stok"><input name="restock" type="checkbox" /></Field></Form></Panel>
    <Panel title="Riwayat kas"><Table headings={['Kas', 'Dibuka', 'Ditutup', 'Modal', 'Seharusnya', 'Dihitung', 'Selisih']} rows={state.shifts.map(item => ({ id: item.id, cells: [item.id, dateText(item.opened), item.closed ? dateText(item.closed) : 'Terbuka', currency(item.opening), currency(item.expected), currency(item.counted), currency(item.closed ? item.counted - item.expected : null)] }))} /></Panel>
    <Panel title="Aktivitas terbaru"><Table headings={['Tanggal', 'Aktivitas', 'Detail']} rows={state.events.map(item => ({ id: item.id, cells: [dateText(item.created), item.kind, <details><summary>Lihat</summary><pre>{JSON.stringify(item.data, null, 2)}</pre></details>] }))} /></Panel>
  </>;
}

function Printer({ state, run, busy }) {
  return <Panel title="Pengaturan struk thermal">
    <p>Pilih lebar struk yang cocok dengan gulungan. Atur ukuran kertas yang sama di pengandar printer Windows, lalu pilih printer di dialog cetak.</p>
    <Form label="Simpan lebar kertas" onSubmit={data => run('owner.printerSettings', Number(data.rollWidth), 'Lebar kertas disimpan.')} disabled={busy}>
      <Field label="Lebar kertas"><select name="rollWidth" defaultValue={state.preferences.rollWidth ?? 58}><option value="58">58 mm</option><option value="80">80 mm</option></select></Field>
    </Form>
    <div className="actions"><button disabled={busy} onClick={() => run('owner.testPrinter', undefined, 'Struk uji dikirim ke printer.')}>Cetak struk uji</button></div>
    <p>Struk uji memakai lebar yang terakhir disimpan dan tidak membuat transaksi.</p>
  </Panel>;
}

function Backups({ state, run, busy }) {
  const { backupFolder, lastBackup, lastAutomatic, backupWarning } = state.preferences;
  return <div className="split">
    <Panel title="Cadangan otomatis">
      <p>Pilih folder pada media terpisah. Cadangan dibuat setiap 24 jam selama aplikasi berjalan, atau saat aplikasi dibuka jika sudah jatuh tempo.</p>
      <p className="file-path">{backupFolder ? `Folder: ${backupFolder}` : 'Cadangan otomatis belum aktif.'}</p>
      {lastAutomatic && <p>Otomatis terakhir: {dateText(lastAutomatic.date)}</p>}
      {backupWarning && <p className="error" role="alert">{backupWarning}</p>}
      <div className="actions">
        <button className="primary" disabled={busy} onClick={() => run('owner.backupFolder')}>{backupFolder ? 'Ganti folder cadangan' : 'Pilih folder cadangan'}</button>
        {backupFolder && <><button disabled={busy} onClick={() => run('owner.retryAutomaticBackup')}>Cadangkan sekarang</button><button disabled={busy} onClick={() => run('owner.stopAutomaticBackup')}>Nonaktifkan otomatis</button></>}
      </div>
    </Panel>
    <Panel title="Cadangan manual & pemulihan">
      <p className="file-path">{lastBackup ? `Terakhir berhasil: ${dateText(lastBackup.date)} · ${lastBackup.destination}` : 'Belum ada cadangan yang tercatat di PC ini.'}</p>
      <p>Pemulihan mengganti seluruh data aktif, termasuk PIN pemilik.</p>
      <div className="actions"><button className="primary" disabled={busy} onClick={() => run('owner.backup', undefined, 'Cadangan disimpan.')}>Buat cadangan</button><button disabled={busy} onClick={() => run('owner.restore', undefined, 'Cadangan dipulihkan. Masuk lagi dengan PIN dari cadangan.')}>Pulihkan cadangan</button></div>
    </Panel>
  </div>;
}

function PageTitle({ eyebrow, title, description, children }) {
  return <div className="page-title">
    <div><small>{eyebrow}</small><h1 tabIndex={-1}>{title}</h1>{description && <p>{description}</p>}</div>
    {children}
  </div>;
}

function Dashboard({ state, navigate, busy }) {
  const { sales, refunds, date } = state.today;
  const expired = state.balances.filter(item => item.expired > 0).length;
  const metrics = [
    ['Penjualan bersih', rupiah(sales.revenue - refunds.revenue), `${refunds.count} pengembalian hari ini`],
    ['Transaksi', String(sales.count), 'Penjualan tercatat hari ini'],
    ['Status kas', state.shift ? 'Terbuka' : 'Ditutup', state.shift ? `Shift #${state.shift.id}` : 'Tidak ada shift aktif'],
    ['Barang kedaluwarsa', String(expired), 'Jenis barang dengan stok kedaluwarsa'],
  ];
  const hasStock = Object.keys(state.availability).some(sku => sku.startsWith('jual:'));
  return <>
    <div className="dashboard-banner">
      <PageTitle eyebrow="RANGKUMAN TOKO" title="Dashboard" description={new Intl.DateTimeFormat('id-ID', { dateStyle: 'full' }).format(new Date(`${date}T12:00:00`))}>
        <button className="banner-action" disabled={busy} onClick={() => navigate('Kasir')}>Buka kasir <span aria-hidden="true">→</span></button>
      </PageTitle>
    </div>
    {!state.imported && <div className="setup-callout"><div><strong>Mulai dengan katalog Alma</strong><p>Impor workbook sebelum mencatat stok atau penjualan.</p></div><button className="primary" onClick={() => navigate('Excel')} disabled={busy}>Impor Excel</button></div>}
    {state.imported && !hasStock && <div className="setup-callout"><div><strong>Belum ada stok siap jual</strong><p>Catat stok fisik atau kemas hasil produksi sebelum berjualan.</p></div><button onClick={() => navigate('Stok')} disabled={busy}>Lihat stok</button></div>}
    <div className="metric-grid" aria-label="Ringkasan hari ini">{metrics.map(([label, value, detail]) => <section className="metric" key={label}>
      <h2>{label}</h2><strong>{value}</strong><p>{detail}</p>
    </section>)}</div>
    <div className="split dashboard-columns">
      <Panel title="Transaksi terbaru">
        <Table headings={['Struk', 'Waktu', 'Total', 'Status']} rows={state.sales.slice(0, 5).map(sale => ({ id: sale.id, cells: [`#${sale.id}`, dateText(sale.created), rupiah(sale.total), <span className={`badge ${sale.reversed ? '' : 'positive'}`}>{sale.reversed ? 'Dikembalikan' : 'Lunas'}</span>] }))} />
        <button onClick={() => navigate('Laporan')} disabled={busy}>Lihat laporan</button>
      </Panel>
      <Panel title="Aksi cepat">
        <div className="quick-actions">
          <button onClick={() => navigate('Stok')} disabled={busy}>Catat stok <span aria-hidden="true">→</span></button>
          <button onClick={() => navigate('Produksi')} disabled={busy}>Catat produksi <span aria-hidden="true">→</span></button>
          <button onClick={() => navigate('Laporan', 'tutup-kas')} disabled={busy || !state.shift}>Tutup kas <span aria-hidden="true">→</span></button>
        </div>
      </Panel>
    </div>
  </>;
}

const ownerPages = [
  ['Dashboard', 'Dashboard', 'grid'],
  ['Stok', 'Stok', 'box', Stock, 'Catat barang masuk dan lihat saldo yang tersedia.'],
  ['Harga', 'Harga', 'tag', Pricing, 'Kelola harga jual, satuan bahan dan estimasi biaya kemasan.'],
  ['Resep & HPP', 'Resep & HPP', 'book', Recipes, 'Tinjau resep dan hitung estimasi biaya produksi.'],
  ['Produksi', 'Produksi', 'layers', Production, 'Catat pembuatan kue dan pengemasan toples.'],
  ['Laporan', 'Laporan', 'chart', Reports, 'Pantau penjualan, pengembalian, dan kas harian.'],
  ['Excel', 'Impor Excel', 'file', Import, 'Tinjau katalog dan data awal dari workbook Alma.'],
  ['Printer', 'Printer', 'print', Printer, 'Atur lebar struk dan uji printer thermal.'],
  ['Cadangan', 'Cadangan', 'drive', Backups, 'Simpan atau pulihkan data dari cadangan lokal.'],
];
const icons = {
  cart: 'M3 4h2l2.4 11h10.9l2.1-7H6M9 20h.01m8 0h.01',
  receipt: 'M6 3l2 2 2-2 2 2 2-2 2 2 2-2v18l-2-2-2 2-2-2-2 2-2-2-2 2V3zm3 6h6m-6 4h6',
  grid: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
  box: 'M4 7l8-4 8 4v10l-8 4-8-4zm0 0 8 4 8-4m-8 4v10',
  tag: 'M4 4h8l8 8-8 8-8-8zm4 4h.01',
  book: 'M5 4h13v16H6a2 2 0 010-4h12M5 4v13m4-9h5m-5 4h5',
  layers: 'm3 8 9-5 9 5-9 5zm0 4 9 5 9-5m-18 4 9 5 9-5',
  chart: 'M4 4v16h16M8 16v-4m4 4V8m4 8v-6',
  file: 'M6 3h8l4 4v14H6zm7 0v5h5M9 12h6m-6 4h6',
  drive: 'M5 5h14l2 10v4H3v-4zm-2 10h18m-5 2h.01',
  print: 'M6 8V3h12v5M6 17H3V8h18v9h-3M6 14h12v7H6zm11-3h.01',
  lock: 'M6 11h12v9H6zm2 0V7a4 4 0 018 0v4m-4 4v2',
};

function Icon({ name }) {
  return <svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]} /></svg>;
}

function Sidebar({ page, owner, busy, navigate }) {
  const item = (id, label, icon) => <button key={id} aria-current={page === id ? 'page' : undefined} onClick={() => navigate(id)} disabled={busy}><Icon name={icon} />{label}</button>;
  return <aside className="sidebar">
    <div className="sidebar-brand"><span className="brand-mark" aria-hidden="true">A</span><div><strong>Alma Cookies</strong><small>RUANG KERJA</small></div></div>
    <nav aria-label="Navigasi utama">
      <div className="nav-group"><small>PENJUALAN</small>{item('Kasir', 'Kasir', 'cart')}{item('Riwayat Struk', 'Riwayat Struk', 'receipt')}</div>
      <div className="nav-group"><small>OPERASIONAL</small>{owner ? ownerPages.map(([id, label, icon]) => item(id, label, icon)) : item('Pemilik', 'Pemilik', 'lock')}</div>
    </nav>
    <div className="sidebar-footer"><span className="offline-dot" aria-hidden="true" /> Offline · Data di PC ini</div>
  </aside>;
}

function App() {
  const [state, setState] = useState(null);
  const [owner, setOwner] = useState(null);
  const [page, setPage] = useState('Kasir');
  const [target, setTarget] = useState('');
  const main = useRef(null);
  const previousPage = useRef(page);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [databaseRevision, setDatabaseRevision] = useState(0);
  async function refresh(asOwner) {
    setState(await command('cashier.state'));
    setOwner(asOwner ? await command('owner.state') : null);
  }
  useEffect(() => { refresh(false).catch(error => setFeedback({ error: true, text: error.message })); }, []);
  useEffect(() => {
    if (previousPage.current !== page) {
      previousPage.current = page;
      window.scrollTo(0, 0);
      const visibleHeading = [...main.current.querySelectorAll('h1')].find(heading => !heading.closest('[hidden]'));
      visibleHeading?.focus({ preventScroll: true });
    }
    if (target) document.getElementById(target)?.focus();
  }, [page, target]);
  async function run(action, input, success) {
    if (!action) { setFeedback({ error: true, text: input }); return false; }
    setBusy(true);
    setFeedback(null);
    try {
      const result = await command(action, input);
      const lock = action === 'lock' || (action === 'owner.restore' && result);
      const unlock = action === 'unlock';
      if (action === 'owner.restore' && result) setDatabaseRevision(revision => revision + 1);
      await refresh(!lock && (unlock || Boolean(owner)));
      if (lock) setPage('Kasir');
      if (unlock) setPage('Dashboard');
      if (success && result !== false) setFeedback({ text: success });
      return result;
    } catch (error) {
      setFeedback({ error: true, text: error.message });
      return false;
    } finally { setBusy(false); }
  }
  async function navigate(next, focus = '') {
    setTarget(focus);
    if (owner && ['Kasir', 'Riwayat Struk'].includes(next)) {
      const result = await run('lock');
      if (result === false) return;
    } else if (owner && next === 'Cadangan') {
      await run('owner.state');
    } else setFeedback(null);
    setPage(next);
  }
  const [, label, , OwnerPage, description] = ownerPages.find(([id]) => id === page) ?? [];
  const cashierPage = ['Kasir', 'Riwayat Struk'].includes(page);
  return <div className="app-shell">
    <Sidebar page={page} owner={owner} busy={busy} navigate={navigate} />
    <div className="workspace">
    <header className="topbar"><span>{cashierPage ? 'Penjualan' : 'Ruang pemilik'} <span aria-hidden="true">/</span> <strong>{label ?? page}</strong></span>{owner && <button disabled={busy} onClick={() => run('lock')}><Icon name="lock" />Kunci akses</button>}</header>
    <main ref={main}>
      <div className="feedback" role={feedback?.error ? 'alert' : 'status'}>{feedback && <p className={feedback.error ? 'error' : 'notice'}>{feedback.text}</p>}{busy && <p>Memproses…</p>}</div>
      {state && <Cashier key={databaseRevision} state={state} run={run} busy={busy} page={page} navigate={navigate} />}
      {state && !cashierPage && <>
        {!owner ? <><PageTitle eyebrow="OPERASIONAL" title="Ruang pemilik" description="Masuk untuk melihat ringkasan toko dan mengelola operasional." /><Panel className="login-panel" title={state.ownerReady ? 'Buka akses pemilik' : 'Buat PIN pemilik'}><Form label={state.ownerReady ? 'Masuk' : 'Simpan PIN dan masuk'} disabled={busy} onSubmit={data => run('unlock', data.pin)}><Field label="PIN · 6–12 angka"><input name="pin" type="password" inputMode="numeric" pattern="[0-9]{6,12}" autoComplete="off" required /></Field></Form></Panel></> : <>
          {page === 'Dashboard' ? <Dashboard state={owner} navigate={navigate} busy={busy} /> : <PageTitle eyebrow="OPERASIONAL" title={label} description={description} />}
          {OwnerPage && <OwnerPage state={owner} run={run} busy={busy} />}
        </>}
      </>}
    </main>
    </div>
  </div>;
}

createRoot(document.getElementById('root')).render(<App />);
