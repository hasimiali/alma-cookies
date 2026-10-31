"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Unit = { id: string; code: string; name: string };
type Supplier = { id: string; name: string; contact?: string };
type Item = {
  id: string;
  name: string;
  sku: string;
  kind: string;
  unit: Unit;
  quantity: string;
  incomingCost: string;
};
type Entry = {
  id: string;
  kind: string;
  item: Item;
  quantity: string;
  totalCost: string;
  batch: string;
  occurredAt: string;
  expiresAt?: string;
  reference: string;
};
type Inventory = {
  units: Unit[];
  suppliers: Supplier[];
  items: Item[];
  entries: Entry[];
};
type Audit = {
  id: string;
  action: string;
  actorId: string;
  entityId: string;
  createdAt: string;
};
const empty: Inventory = { units: [], suppliers: [], items: [], entries: [] };
async function api(path: string, body?: unknown) {
  const res = await fetch(`/api/admin/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = await res.json();
  if (!res.ok)
    throw new Error(
      res.status === 401
        ? "Sesi tidak tersedia. Silakan masuk kembali."
        : (data.message ?? "Permintaan gagal"),
    );
  return data;
}
function values(event: FormEvent<HTMLFormElement>) {
  return Object.fromEntries(
    [...new FormData(event.currentTarget)].filter(([, value]) => value !== ""),
  );
}
export function AdminPanel() {
  const [auth, setAuth] = useState<"checking" | "login" | "ready">("checking");
  const [email, setEmail] = useState("");
  const [inventory, setInventory] = useState<Inventory>(empty);
  const [audit, setAudit] = useState<Audit[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("Stok");
  async function refresh() {
    const [data, history] = await Promise.all([api("inventory"), api("audit")]);
    setInventory(data);
    setAudit(history);
  }
  useEffect(() => {
    let active = true;
    api("auth/me")
      .then(async (me) => {
        if (!active) return;
        setEmail(me.email);
        await refresh();
        if (active) setAuth("ready");
      })
      .catch(() => {
        if (active) setAuth("login");
      });
    return () => {
      active = false;
    };
  }, []);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = values(event);
    setBusy(true);
    setMessage("");
    try {
      const me = await api("auth/login", body);
      setEmail(me.email);
      await refresh();
      setAuth("ready");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function save(event: FormEvent<HTMLFormElement>, path: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = values(event);
    setBusy(true);
    setMessage("");
    try {
      await api(path, body);
      form.reset();
      if (path === "stock") {
        const field = form.elements.namedItem("requestId") as HTMLInputElement;
        field.value = crypto.randomUUID();
      }
      await refresh();
      setMessage("Data tersimpan. Saldo dan audit diperbarui.");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="admin-shell">
      <header>
        <Link href="/">Alma Cookies</Link>
        <span>Operasional / Admin</span>
      </header>
      <p className="admin-notice">
        Tahap 1: master dan stok masuk. Produksi, packing, parcel, pesanan,
        serta laporan laba belum tersedia. Tidak ada data bisnis contoh.
      </p>
      <div role="status" aria-live="polite" className="admin-message">
        {message}
      </div>
      {auth === "checking" ? (
        <p>Memeriksa sesi…</p>
      ) : auth === "login" ? (
        <section className="admin-login">
          <h1>Masuk admin</h1>
          <p>Akun disediakan secara privat. Tidak ada pendaftaran publik.</p>
          <form onSubmit={login}>
            <label>
              Email
              <input
                name="email"
                type="email"
                autoComplete="username"
                required
                maxLength={254}
              />
            </label>
            <label>
              Kata sandi
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={256}
              />
            </label>
            <button disabled={busy}>{busy ? "Memproses…" : "Masuk"}</button>
          </form>
        </section>
      ) : (
        <>
          <div className="admin-top">
            <h1>Persediaan Alma</h1>
            <p>{email}</p>
            <button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api("auth/logout", {});
                  setInventory(empty);
                  setAudit([]);
                  setAuth("login");
                  setMessage("Anda telah keluar.");
                } catch (error) {
                  setMessage((error as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              Keluar
            </button>
          </div>
          <nav aria-label="Modul admin">
            {["Stok", "Master", "Penerimaan", "Audit"].map((name) => (
              <button
                key={name}
                aria-current={tab === name ? "page" : undefined}
                onClick={() => setTab(name)}
              >
                {name}
              </button>
            ))}
          </nav>
          {tab === "Stok" && (
            <section>
              <h2>Saldo bahan & kemasan</h2>
              <p>
                Jumlah dalam satuan dasar: gram untuk bahan, pcs untuk kemasan.
                Nilai di bawah adalah akumulasi biaya stok masuk, bukan laba
                atau valuasi HPP.
              </p>
              {!inventory.items.length ? (
                <p>
                  Belum ada barang. Tambahkan satuan dan barang pada Master.
                </p>
              ) : (
                <div className="admin-table">
                  <table>
                    <caption>Saldo stok masuk</caption>
                    <thead>
                      <tr>
                        <th>SKU / Barang</th>
                        <th>Jenis</th>
                        <th>Jumlah</th>
                        <th>Biaya masuk (Rp)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inventory.items.map((item) => (
                        <tr key={item.id}>
                          <td>
                            {item.sku} / {item.name}
                          </td>
                          <td>
                            {item.kind === "MATERIAL" ? "Bahan" : "Kemasan"}
                          </td>
                          <td>
                            {item.quantity} {item.unit.code}
                          </td>
                          <td>{item.incomingCost}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
          {tab === "Master" && (
            <section>
              <h2>Master persediaan</h2>
              <div className="admin-grid">
                <article>
                  <h3>Satuan dasar</h3>
                  <ul>
                    {inventory.units.map((u) => (
                      <li key={u.id}>
                        {u.code} — {u.name}
                      </li>
                    ))}
                  </ul>
                  <form onSubmit={(e) => save(e, "units")}>
                    <label>
                      Kode
                      <select name="code">
                        <option value="g">g</option>
                        <option value="pcs">pcs</option>
                      </select>
                    </label>
                    <label>
                      Nama
                      <input name="name" required maxLength={160} />
                    </label>
                    <label>
                      Dimensi
                      <select name="dimension">
                        <option value="MASS">Massa (g)</option>
                        <option value="COUNT">Jumlah (pcs)</option>
                      </select>
                    </label>
                    <button disabled={busy}>Tambah satuan</button>
                  </form>
                </article>
                <article>
                  <h3>Supplier</h3>
                  <ul>
                    {inventory.suppliers.map((s) => (
                      <li key={s.id}>
                        {s.name}
                        {s.contact ? ` — ${s.contact}` : ""}
                      </li>
                    ))}
                  </ul>
                  <form onSubmit={(e) => save(e, "suppliers")}>
                    <label>
                      Nama supplier
                      <input name="name" required maxLength={160} />
                    </label>
                    <label>
                      Kontak
                      <input name="contact" maxLength={500} />
                    </label>
                    <button disabled={busy}>Tambah supplier</button>
                  </form>
                </article>
                <article>
                  <h3>Bahan / kemasan</h3>
                  <form onSubmit={(e) => save(e, "items")}>
                    <label>
                      SKU
                      <input name="sku" required maxLength={160} />
                    </label>
                    <label>
                      Nama barang
                      <input name="name" required maxLength={160} />
                    </label>
                    <label>
                      Jenis
                      <select name="kind">
                        <option value="MATERIAL">Bahan (gram)</option>
                        <option value="PACKAGING">Kemasan (pcs)</option>
                      </select>
                    </label>
                    <label>
                      Satuan
                      <select name="unitId" required defaultValue="">
                        <option value="" disabled>
                          Pilih satuan
                        </option>
                        {inventory.units.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.code}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button disabled={busy || !inventory.units.length}>
                      Tambah barang
                    </button>
                  </form>
                </article>
              </div>
            </section>
          )}
          {tab === "Penerimaan" && (
            <section>
              <h2>Penerimaan & saldo awal</h2>
              <p>
                Gunakan satu baris per barang/batch. Biaya adalah nilai seluruh
                batch dalam rupiah, bukan harga per gram. Catatan bersifat
                permanen; periksa sebelum menyimpan. Konversikan kg ke gram
                sebelum input.
              </p>
              <form
                className="admin-stock-form"
                onSubmit={(e) => save(e, "stock")}
              >
                <input
                  type="hidden"
                  name="requestId"
                  defaultValue={crypto.randomUUID()}
                />
                <label>
                  Jenis transaksi
                  <select name="kind">
                    <option value="RECEIPT">Penerimaan pembelian</option>
                    <option value="OPENING">Saldo awal</option>
                  </select>
                </label>
                <label>
                  Barang
                  <select name="itemId" defaultValue="" required>
                    <option value="" disabled>
                      Pilih barang
                    </option>
                    {inventory.items.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.unit.code})
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Supplier (pembelian saja)
                  <select name="supplierId" defaultValue="">
                    <option value="">Tanpa supplier / saldo awal</option>
                    {inventory.suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Jumlah dalam satuan dasar
                  <input
                    name="quantity"
                    inputMode="decimal"
                    pattern="[0-9]+([.][0-9]{1,3})?"
                    required
                  />
                </label>
                <label>
                  Total biaya batch (Rp)
                  <input
                    name="totalCost"
                    inputMode="decimal"
                    pattern="[0-9]+([.][0-9]{1,2})?"
                    required
                  />
                </label>
                <label>
                  Batch
                  <input name="batch" required maxLength={160} />
                </label>
                <label>
                  Tanggal masuk
                  <input name="occurredAt" type="date" required />
                </label>
                <label>
                  Kedaluwarsa (opsional)
                  <input name="expiresAt" type="date" />
                </label>
                <label>
                  Referensi nota / hitung fisik
                  <input name="reference" required maxLength={160} />
                </label>
                <label>
                  Catatan
                  <input name="note" maxLength={500} />
                </label>
                <button disabled={busy || !inventory.items.length}>
                  Simpan stok masuk
                </button>
              </form>
              <h3>100 transaksi terbaru</h3>
              {inventory.entries.length ? (
                <div className="admin-table">
                  <table>
                    <caption>Riwayat stok masuk</caption>
                    <thead>
                      <tr>
                        <th>Tanggal / Jenis</th>
                        <th>Barang / Batch</th>
                        <th>Jumlah</th>
                        <th>Biaya (Rp)</th>
                        <th>Kedaluwarsa / Referensi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {inventory.entries.map((e) => (
                        <tr key={e.id}>
                          <td>
                            {e.occurredAt.slice(0, 10)} / {e.kind}
                          </td>
                          <td>
                            {e.item.name} / {e.batch}
                          </td>
                          <td>
                            {e.quantity} {e.item.unit.code}
                          </td>
                          <td>{e.totalCost}</td>
                          <td>
                            {e.expiresAt?.slice(0, 10) ?? "—"} / {e.reference}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p>Belum ada transaksi.</p>
              )}
            </section>
          )}
          {tab === "Audit" && (
            <section>
              <h2>100 aktivitas terbaru</h2>
              <p>
                ID pelaku dan entitas dipertahankan untuk penelusuran. Tidak ada
                kontrol penghapusan audit.
              </p>
              <ol className="admin-audit">
                {audit.map((a) => (
                  <li key={a.id}>
                    <strong>{a.action}</strong>
                    <br />
                    {a.createdAt} · Pelaku {a.actorId}
                    <br />
                    Entitas {a.entityId}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}
    </main>
  );
}
