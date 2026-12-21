import React, { cloneElement, useEffect, useId, useState } from 'react';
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
function Panel({ title, children }) {
  return <section className="panel"><h2>{title}</h2>{children}</section>;
}
function Table({ headings, rows }) {
  return <div className="table-scroll" tabIndex={0} role="region" aria-label={headings.join(', ')}><table>
    <thead><tr>{headings.map(heading => <th scope="col" key={heading}>{heading}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map(({ id, cells }) => <tr key={id}>{cells.map((cell, index) => <td key={index}>{cell}</td>)}</tr>) : <tr><td colSpan={headings.length}>Belum ada data.</td></tr>}</tbody>
  </table></div>;
}

function Cashier({ state, run, busy }) {
  const { catalog, shift } = state;
  const [mode, setMode] = useState('jar');
  const [container, setContainer] = useState('');
  const [cookies, setCookies] = useState([]);
  const [cart, setCart] = useState([]);
  const [cash, setCash] = useState('');
  const [search, setSearch] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [history, setHistory] = useState(null);
  const [offset, setOffset] = useState(0);
  const [request, setRequest] = useState(() => crypto.randomUUID());
  const jarIds = mode === 'jar' ? (container ? [container] : []) : catalog.parcels.find(item => item.id === container)?.jars ?? [];
  let lines = [];
  let cartError = '';
  try { lines = cart.map(item => quote(catalog, item)); } catch (error) { cartError = error.message; }
  const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
  const resetSelection = (nextMode, id) => { setMode(nextMode); setContainer(id); setCookies([]); setSearch(''); };
  const changeCart = value => { setCart(value); setRequest(crypto.randomUUID()); };
  const print = (id, format) => run(format, id, format === 'pdf' ? 'PDF disimpan.' : 'Struk dikirim ke printer.');
  const loadHistory = next => run('cashier.history', next).then(result => { if (result) { setHistory(result); setOffset(next); } });
  return <>
    <div className="page-title"><div><small>OPERASIONAL TOKO</small><h1>Kasir</h1></div><span className="status">{shift ? `Kas #${shift.id} terbuka` : 'Kas ditutup'}</span></div>
    {!catalog.variants.length && <p className="notice">Pemilik perlu mengimpor katalog sebelum transaksi pertama.</p>}
    {!shift && state.ownerReady && <Panel title="Buka kas"><Form label="Buka kas" disabled={busy} onSubmit={data => run('cashier.openShift', Number(data.opening), 'Kas dibuka.')}><Field label="Modal tunai (Rp)"><NumberInput name="opening" defaultValue={0} /></Field></Form></Panel>}
    <div className="split">
      <Panel title="Pilih produk">
        <Form label="Tambah ke keranjang" disabled={busy || !catalog.variants.length} onSubmit={data => {
          const selection = { mode, container, cookies: jarIds.map((_, i) => cookies[i] ?? ''), quantity: Number(data.count) };
          try { quote(catalog, selection); changeCart([...cart, selection]); } catch (error) { run(null, error.message); }
        }}>
          <Field label="Jenis"><select value={mode} onChange={event => resetSelection(event.target.value, '')}><option value="jar">Toples</option><option value="parcel">Parcel</option></select></Field>
          <Field label={mode === 'jar' ? 'Ukuran toples' : 'Kemasan parcel'}><select required value={container} onChange={event => resetSelection(mode, event.target.value)}><Options items={mode === 'jar' ? catalog.jars : catalog.parcels} /></select></Field>
          {jarIds.length > 0 && <Field label="Cari kue"><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Nama kue" /></Field>}
          {jarIds.map((jarId, index) => <Field key={`${container}-${index}`} label={`Isi toples ${index + 1}`}><select required value={cookies[index] ?? ''} onChange={event => {
            const next = [...cookies]; next[index] = event.target.value; setCookies(next);
          }}><Options items={catalog.variants.filter(item => item.jarId === jarId).map(item => ({ id: item.cookieId, name: `${catalog.cookies.find(cookie => cookie.id === item.cookieId).name} · ${item.grams} g · ${rupiah(item.price)} · Stok ${state.availability[`jual:${item.id}`] ?? 0}` })).filter(item => item.id === cookies[index] || item.name.toLowerCase().includes(search.toLowerCase()))} /></select></Field>)}
          {mode === 'parcel' && container && <p>Kemasan per parcel: {rupiah(catalog.parcels.find(item => item.id === container).packagingPrice)} · Stok {state.availability[`kemasan:${container}`] ?? 0}</p>}
          <Field label="Jumlah"><NumberInput name="count" defaultValue={1} min={1} max={99} /></Field>
        </Form>
      </Panel>
      <Panel title="Keranjang & pembayaran">
        {!cart.length && <p>Keranjang kosong.</p>}
        {cartError && <p role="alert">{cartError}</p>}
        {cart.map((item, index) => <div className="cart-line" key={index}><div><strong>{item.quantity} × {lines[index]?.name ?? item.container}</strong><p>{lines[index]?.slots.map(slot => slot.cookie).join(', ')}</p>{currency(lines[index]?.subtotal)}</div><button type="button" onClick={() => changeCart(cart.filter((_, i) => i !== index))} disabled={busy}>Hapus</button></div>)}
        <p className="total">{rupiah(total)}</p>
        <Form label="Selesaikan pembayaran tunai" disabled={busy || !shift || !cart.length || Boolean(cartError)} onSubmit={() => run('cashier.sell', { request, selections: cart, expected: total, cash: Number(cash) }, 'Pembayaran disimpan.').then(result => {
          if (result) { setReceipt(result); changeCart([]); setCash(''); setHistory(null); setOffset(0); }
        })}>
          <Field label="Uang diterima (Rp)"><NumberInput name="cash" min={total} value={cash} onChange={event => setCash(event.target.value)} /></Field>
          <p>Kembalian: <strong>{cash && Number(cash) >= total ? rupiah(Number(cash) - total) : '—'}</strong></p>
        </Form>
        {receipt && <div className="receipt" aria-live="polite"><strong>Struk #{receipt.id} · {rupiah(receipt.total)}</strong><p>Tunai {rupiah(receipt.cash)} · Kembalian {rupiah(receipt.cash - receipt.total)}</p><div className="actions"><button disabled={busy} onClick={() => print(receipt.id, 'print')}>Cetak thermal</button><button disabled={busy} onClick={() => print(receipt.id, 'pdf')}>Simpan PDF</button></div></div>}
      </Panel>
    </div>
    <Panel title="Riwayat struk"><Table headings={['Struk', 'Tanggal', 'Total', 'Status', 'Aksi']} rows={(history ?? state.sales).map(sale => ({ id: sale.id, cells: [`#${sale.id}`, dateText(sale.created), rupiah(sale.total), sale.reversed ? 'Dikembalikan' : 'Lunas', <button disabled={busy} onClick={() => run('cashier.receipt', sale.id).then(result => { if (result) setReceipt(result); })}>Pilih struk</button>] }))} /><div className="actions"><button disabled={busy || !offset} onClick={() => loadHistory(offset - 100)}>Sebelumnya</button><button disabled={busy || (history ?? state.sales).length < 100} onClick={() => loadHistory(offset + 100)}>Berikutnya</button></div></Panel>
  </>;
}

function Import({ state, run, busy }) {
  const [preview, setPreview] = useState(null);
  const catalog = preview?.catalog;
  const issues = preview?.issues ?? state.imported?.issues;
  return <Panel title="Impor workbook Alma 2026">
    <p>Harga final, netto, dan kemasan dibandingkan dengan aturan katalog Alma. Harga draft, stok fisik, serta harga pembelian kemasan tidak diisi dari harga jual Excel.</p>
    {!state.imported && <button disabled={busy} onClick={() => run('owner.preview').then(result => setPreview(result ?? null))}>Pilih workbook .xlsx</button>}
    {state.imported && <p className="notice">Impor awal disetujui {dateText(state.imported.created)}.</p>}
    {preview && !state.imported && <>
      <p>{preview.sheets} sheet · {catalog.variants.length} SKU toples · {catalog.parcels.length} parcel · {preview.supplies.length} harga acuan · {preview.recipes.length} draft resep</p>
      <p>Catatan di bawah tidak menghalangi impor data yang lolos. Resep tetap berupa draft sampai ditinjau pemilik.</p>
      <button className="primary" disabled={busy} onClick={() => run('owner.importWorkbook', undefined, 'Impor awal disimpan.')}>Setujui impor awal</button>
      <details><summary>Pratinjau harga jual dan netto</summary><Table headings={['Kue', 'Toples', 'Netto', 'Harga']} rows={catalog.variants.map(item => ({ id: item.id, cells: [catalog.cookies.find(cookie => cookie.id === item.cookieId).name, catalog.jars.find(jar => jar.id === item.jarId).name, `${item.grams} g`, rupiah(item.price)] }))} /><Table headings={['Parcel', 'Harga kemasan']} rows={catalog.parcels.map(item => ({ id: item.id, cells: [item.name, rupiah(item.packagingPrice)] }))} /></details>
    </>}
    {issues?.length > 0 && <details open><summary>{issues.length} catatan validasi</summary><Table headings={['Sheet', 'Sel', 'Catatan']} rows={issues.map((issue, id) => ({ id, cells: [issue.sheet, issue.cell, issue.message] }))} /></details>}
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
      <Panel title="Tutup kas"><Form label="Tutup kas" disabled={busy || !state.shift} onSubmit={data => run('owner.closeShift', Number(data.counted), 'Kas ditutup.').then(result => { if (result) setClose(result); })}><Field label="Tunai hasil hitung (Rp)"><NumberInput name="counted" /></Field></Form>{close && <p>Seharusnya {rupiah(close.expected)} · Dihitung {rupiah(close.counted)} · Selisih {rupiah(close.discrepancy)}</p>}</Panel>
    </div>
    <Panel title="Pengembalian penuh"><p>Masukkan nomor struk dan kembalikan uang tunai sebesar total struk. Kembalikan stok hanya jika seluruh barang masih layak dijual.</p><Form label="Catat pengembalian tunai" disabled={busy || !state.shift} onSubmit={data => {
      if (window.confirm(`Catat pengembalian penuh untuk struk #${data.id}?`)) run('owner.refund', { id: Number(data.id), reason: data.reason, restock: data.restock === 'on' }, 'Pengembalian disimpan.').then(result => { if (result !== false) setReport(null); });
    }}><Field label="Nomor struk"><NumberInput name="id" min={1} /></Field><Field label="Alasan"><input name="reason" required maxLength={250} /></Field><Field label="Masukkan kembali semua stok"><input name="restock" type="checkbox" /></Field></Form></Panel>
    <Panel title="Riwayat kas"><Table headings={['Kas', 'Dibuka', 'Ditutup', 'Modal', 'Seharusnya', 'Dihitung', 'Selisih']} rows={state.shifts.map(item => ({ id: item.id, cells: [item.id, dateText(item.opened), item.closed ? dateText(item.closed) : 'Terbuka', currency(item.opening), currency(item.expected), currency(item.counted), currency(item.closed ? item.counted - item.expected : null)] }))} /></Panel>
    <Panel title="Aktivitas terbaru"><Table headings={['Tanggal', 'Aktivitas', 'Detail']} rows={state.events.map(item => ({ id: item.id, cells: [dateText(item.created), item.kind, <details><summary>Lihat</summary><pre>{JSON.stringify(item.data, null, 2)}</pre></details>] }))} /></Panel>
  </>;
}

const ownerTabs = [['Excel', Import], ['Stok', Stock], ['Harga', Pricing], ['Resep & HPP', Recipes], ['Produksi', Production], ['Laporan', Reports]];
function App() {
  const [state, setState] = useState(null);
  const [owner, setOwner] = useState(null);
  const [view, setView] = useState('Kasir');
  const [tab, setTab] = useState('Excel');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  async function refresh(asOwner) {
    setState(await command('cashier.state'));
    setOwner(asOwner ? await command('owner.state') : null);
  }
  useEffect(() => { refresh(false).catch(error => setFeedback({ error: true, text: error.message })); }, []);
  async function run(action, input, success) {
    if (!action) { setFeedback({ error: true, text: input }); return false; }
    setBusy(true);
    setFeedback(null);
    try {
      const result = await command(action, input);
      const lock = action === 'lock' || (action === 'owner.restore' && result);
      const unlock = action === 'unlock';
      if (lock) setView('Kasir');
      if (unlock) setView('Pemilik');
      await refresh(!lock && (unlock || Boolean(owner)));
      if (success && result !== false) setFeedback({ text: success });
      return result;
    } catch (error) {
      setFeedback({ error: true, text: error.message });
      return false;
    } finally { setBusy(false); }
  }
  const OwnerTab = ownerTabs.find(([label]) => label === tab)?.[1];
  return <>
    <header><strong>ALMA COOKIES</strong><nav aria-label="Ruang kerja"><button aria-pressed={view === 'Kasir'} onClick={() => owner ? run('lock') : setView('Kasir')} disabled={busy}>Kasir</button><button aria-pressed={view !== 'Kasir'} onClick={() => setView('Pemilik')} disabled={busy}>Pemilik</button></nav><span>• Offline</span></header>
    <main>
      <div className="feedback" role={feedback?.error ? 'alert' : 'status'}>{feedback && <p className={feedback.error ? 'error' : 'notice'}>{feedback.text}</p>}{busy && <p>Memproses…</p>}</div>
      {state && <div hidden={view !== 'Kasir'}><Cashier state={state} run={run} busy={busy} /></div>}
      {state && view === 'Pemilik' && <>
        <div className="page-title"><div><small>OPERASIONAL TOKO</small><h1>Ruang pemilik</h1></div></div>
        {!owner ? <Panel title={state.ownerReady ? 'Buka akses pemilik' : 'Buat PIN pemilik'}><Form label={state.ownerReady ? 'Masuk' : 'Simpan PIN dan masuk'} disabled={busy} onSubmit={data => run('unlock', data.pin)}><Field label="PIN · 6–12 angka"><input name="pin" type="password" inputMode="numeric" pattern="[0-9]{6,12}" autoComplete="off" required /></Field></Form></Panel> : <>
          <nav className="tabs" aria-label="Menu pemilik">{ownerTabs.map(([label]) => <button key={label} aria-pressed={tab === label} onClick={() => setTab(label)} disabled={busy}>{label}</button>)}<button aria-pressed={tab === 'Data'} onClick={() => setTab('Data')} disabled={busy}>Cadangan</button></nav>
          {OwnerTab && <OwnerTab state={owner} run={run} busy={busy} />}
          {tab === 'Data' && <Panel title="Cadangan database"><p>Simpan salinan database ke media lain. Pemulihan mengganti seluruh data aktif, termasuk PIN pemilik.</p><div className="actions"><button disabled={busy} onClick={() => run('owner.backup', undefined, 'Cadangan disimpan.')}>Buat cadangan</button><button disabled={busy} onClick={() => run('owner.restore', undefined, 'Cadangan dipulihkan. Masuk lagi dengan PIN dari cadangan.')}>Pulihkan cadangan</button></div></Panel>}
        </>}
      </>}
    </main>
  </>;
}

createRoot(document.getElementById('root')).render(<App />);
