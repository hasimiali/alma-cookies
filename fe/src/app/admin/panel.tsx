"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Dropdown } from "@/components/ui/dropdown";
import { OperationsPanel } from "./operations-panel";
import { DataList } from "./data-list";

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
  supplier?: Supplier;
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
type Summary = {
  expiringCount: number;
  expiredCount: number;
  expiring: Entry[];
};
const empty: Inventory = { units: [], suppliers: [], items: [], entries: [] };
const navigation = [
  ["", "Ringkasan", "grid"],
  ["persediaan", "Persediaan", "box"],
  ["penerimaan", "Penerimaan stok", "receipt"],
  ["katalog", "Katalog & parcel", "box"],
  ["resep", "Resep & biaya", "receipt"],
  ["produksi", "Produksi", "box"],
  ["pengemasan", "Pengemasan", "box"],
  ["pesanan", "Pesanan", "people"],
  ["laporan", "Laporan penyerahan", "history"],
  ["bahan", "Bahan & kemasan", "box"],
  ["supplier", "Supplier", "people"],
  ["satuan", "Satuan", "unit"],
  ["audit", "Aktivitas audit", "history"],
];
const actionNames: Record<string, string> = {
  LOGIN: "Admin masuk",
  LOGOUT: "Admin keluar",
  CREATE_ITEM: "Barang ditambahkan",
  CREATE_UNIT: "Satuan ditambahkan",
  CREATE_SUPPLIER: "Supplier ditambahkan",
  STOCK_OPENING: "Saldo awal dicatat",
  STOCK_RECEIPT: "Pembelian diterima",
  PROVISION_ADMIN: "Akun admin dibuat",
};
function Icon({ name = "grid" }: { name?: string }) {
  const paths: Record<string, string> = {
    grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    box: "m3 7 9-4 9 4v10l-9 4-9-4z M3 7l9 4 9-4 M12 11v10",
    receipt: "M5 3h14v18l-3-2-4 2-4-2-3 2z M8 7h8 M8 11h8 M8 15h4",
    people:
      "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M17 4a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-4",
    unit: "M4 4h16v16H4z M8 4v5 M12 4v3 M16 4v5",
    history: "M3 12a9 9 0 1 0 3-7 M3 3v5h5 M12 7v5l3 2",
  };
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
function money(value: string) {
  const [whole, fraction] = value.split(".");
  return `Rp ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}${fraction ? `,${fraction.padEnd(2, "0")}` : ""}`;
}
class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
async function api(path: string, body?: unknown) {
  const response = await fetch(`/api/admin/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json();
  if (!response.ok)
    throw new ApiError(
      response.status === 401
        ? "Sesi tidak tersedia. Silakan masuk kembali."
        : (data.message ?? "Permintaan gagal"),
      response.status,
    );
  return data;
}
const formValues = (form: HTMLFormElement) =>
  Object.fromEntries(
    [...new FormData(form)].filter(([, value]) => value !== ""),
  );

export function AdminPanel() {
  const pathname = usePathname();
  const params = useSearchParams();
  const section = pathname.split("/")[2] ?? "";
  const title = navigation.find(([path]) => path === section)?.[1] ?? "Admin";
  const [auth, setAuth] = useState<"checking" | "login" | "ready" | "error">(
    "checking",
  );
  const [email, setEmail] = useState("");
  const [inventory, setInventory] = useState<Inventory>(empty);
  const [audit, setAudit] = useState<Audit[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [summaryError, setSummaryError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [kindOverride, setKindOverride] = useState<string | null>(null);
  const kind =
    kindOverride ?? (params.get("jenis") === "OPENING" ? "OPENING" : "RECEIPT");
  const [itemId, setItemId] = useState("");
  const [review, setReview] = useState<{
    form: HTMLFormElement;
    body: Record<string, FormDataEntryValue>;
  } | null>(null);
  const zeroItems = inventory.items.filter(
    (item) => Number(item.quantity) === 0,
  );
  const filtered = inventory.items.filter(
    (item) =>
      `${item.name} ${item.sku}`.toLowerCase().includes(search.toLowerCase()) &&
      (filter === "ALL" ||
        (filter === "ZERO"
          ? Number(item.quantity) === 0
          : item.kind === filter)),
  );
  const selected = inventory.items.find((item) => item.id === itemId);
  function clearPrivateData() {
    setInventory(empty);
    setAudit([]);
    setSummary(null);
    setReview(null);
    setMobileOpen(false);
  }
  function failed(error: unknown) {
    if (error instanceof ApiError && error.status === 401) {
      clearPrivateData();
      setAuth("login");
    }
    setMessage(
      error instanceof Error
        ? error.message
        : "Permintaan gagal. Silakan coba lagi.",
    );
  }
  async function refresh() {
    const [data, history] = await Promise.all([api("inventory"), api("audit")]);
    setInventory(data);
    setAudit(history);
    try {
      setSummary(await api("dashboard"));
      setSummaryError("");
    } catch (error) {
      setSummary(null);
      setSummaryError(
        "Informasi kedaluwarsa gagal dimuat. Muat ulang; pastikan backend sudah dibangun ulang.",
      );
      if (error instanceof ApiError && error.status === 401) throw error;
    }
  }
  async function initialize() {
    setAuth("checking");
    try {
      const me = await api("auth/me");
      setEmail(me.email);
      await refresh();
      setAuth("ready");
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearPrivateData();
        setAuth("login");
      } else {
        setAuth("error");
        failed(error);
      }
    }
  }
  useEffect(() => {
    void Promise.resolve().then(
      initialize,
    ); /* Initial session check only; backend checks every data request. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = formValues(event.currentTarget);
    setBusy(true);
    setMessage("");
    setKindOverride(null);
    try {
      const me = await api("auth/login", body);
      setEmail(me.email);
      await refresh();
      setAuth("ready");
    } catch (error) {
      failed(error);
    } finally {
      setBusy(false);
    }
  }
  async function persist(
    form: HTMLFormElement,
    body: Record<string, FormDataEntryValue>,
    path: string,
  ) {
    setBusy(true);
    setMessage("");
    try {
      await api(path, body);
      form.reset();
      setReview(null);
      if (path === "stock") {
        (form.elements.namedItem("requestId") as HTMLInputElement).value =
          crypto.randomUUID();
        setItemId("");
      }
      setMessage("Data tersimpan.");
      try {
        await refresh();
        setMessage("Data tersimpan. Saldo dan audit diperbarui.");
      } catch (error) {
        failed(error);
        setMessage(
          "Data sudah tersimpan, tetapi daftar gagal diperbarui. Jangan kirim ulang. Muat ulang atau masuk kembali.",
        );
      }
    } catch (error) {
      failed(error);
    } finally {
      setBusy(false);
    }
  }
  async function save(event: FormEvent<HTMLFormElement>, path: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = formValues(form);
    if (path === "stock") {
      setReview({ form, body });
      return;
    }
    await persist(form, body, path);
  }
  async function logout() {
    setBusy(true);
    try {
      await api("auth/logout", {});
      clearPrivateData();
      setAuth("login");
      setMessage("Anda telah keluar.");
    } catch (error) {
      failed(error);
    } finally {
      setBusy(false);
    }
  }
  const sidebar = (
    <>
      <Link href="/" className="admin-brand">
        Alma Cookies<span>ADMIN OPERASIONAL</span>
      </Link>
      <p className="admin-nav-label">WORKSPACE</p>
      <nav aria-label="Modul admin">
        {navigation.map(([path, label, icon], index) => (
          <div key={path}>
            {index === 3 && (
              <p className="admin-nav-label">PENJUALAN & PRODUKSI</p>
            )}
            {index === 9 && <p className="admin-nav-label">MASTER DATA</p>}
            {index === 12 && <p className="admin-nav-label">PENELUSURAN</p>}
            <Link
              href={`/admin${path ? `/${path}` : ""}`}
              aria-current={section === path ? "page" : undefined}
              onClick={() => {
                setMobileOpen(false);
                setMessage("");
              }}
            >
              <Icon name={icon} />
              {label}
            </Link>
          </div>
        ))}
      </nav>
      <footer className="admin-account">
        <span className="admin-avatar">{email.slice(0, 1).toUpperCase()}</span>
        <div>
          <strong>Administrator</strong>
          <span>{email}</span>
        </div>
        <button onClick={logout} disabled={busy}>
          Keluar
        </button>
      </footer>
    </>
  );
  return (
    <div
      className={`admin-shell ${auth === "ready" ? "is-authenticated" : ""}`}
    >
      {auth === "ready" && <aside className="admin-sidebar">{sidebar}</aside>}
      <main className="admin-main" id="admin-content">
        <header className="admin-toolbar">
          {auth === "ready" ? (
            <>
              <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
                <Dialog.Trigger
                  className="admin-menu-button"
                  aria-label="Buka navigasi admin"
                >
                  ☰
                </Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Overlay className="admin-drawer-overlay" />
                  <Dialog.Content className="admin-drawer">
                    <Dialog.Title className="admin-sr-only">
                      Navigasi admin
                    </Dialog.Title>
                    <Dialog.Description className="admin-sr-only">
                      Pilih halaman operasional Alma.
                    </Dialog.Description>
                    <Dialog.Close
                      className="admin-drawer-close"
                      aria-label="Tutup navigasi admin"
                    >
                      ×
                    </Dialog.Close>
                    {sidebar}
                  </Dialog.Content>
                </Dialog.Portal>
              </Dialog.Root>
              <span>
                Workspace <span aria-hidden="true">/</span>{" "}
                <strong>{title}</strong>
              </span>
              <button
                className="admin-refresh"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await refresh();
                    setMessage("Data diperbarui.");
                  } catch (error) {
                    failed(error);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Muat ulang
              </button>
            </>
          ) : (
            <>
              <Link href="/">Alma Cookies</Link>
              <span>Akses privat</span>
            </>
          )}
        </header>
        <div className="admin-content">
          <div
            role="status"
            aria-live="polite"
            className={`admin-message ${message ? "has-message" : ""}`}
          >
            {message}
          </div>
          {auth === "checking" ? (
            <p className="admin-empty">Memeriksa sesi dan memuat workspace…</p>
          ) : auth === "error" ? (
            <section className="admin-login">
              <h1>Workspace belum tersedia</h1>
              <p>Periksa koneksi backend, lalu coba kembali.</p>
              <button onClick={initialize}>Coba lagi</button>
            </section>
          ) : auth === "login" ? (
            <section className="admin-login">
              <span className="admin-eyebrow">ALMA / WORKSPACE</span>
              <h1>Masuk admin</h1>
              <p>
                Akun disediakan secara privat. Tidak ada pendaftaran publik.
              </p>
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
              <Link href="/">← Kembali ke website</Link>
            </section>
          ) : (
            <>
              <div className="admin-page-heading">
                <div>
                  <span className="admin-eyebrow">
                    ALMA COOKIES / OPERASIONAL
                  </span>
                  <h1>{title}</h1>
                  <p>
                    {section === ""
                      ? "Selamat datang. Lihat persediaan dan hal yang perlu diperhatikan hari ini."
                      : "Pencatatan yang jelas, satu langkah pada satu waktu."}
                  </p>
                </div>
                {section !== "penerimaan" && (
                  <Link className="admin-primary-link" href="/admin/penerimaan">
                    + Catat penerimaan
                  </Link>
                )}
              </div>
              {section === "" && (
                <>
                  <div className="admin-stats">
                    {[
                      [
                        "Bahan terdaftar",
                        inventory.items.filter(
                          (item) => item.kind === "MATERIAL",
                        ).length,
                        "Jenis bahan dalam master",
                        "box",
                      ],
                      [
                        "Kemasan terdaftar",
                        inventory.items.filter(
                          (item) => item.kind === "PACKAGING",
                        ).length,
                        "Jenis kemasan dalam master",
                        "box",
                      ],
                      [
                        "Barang tanpa stok",
                        zeroItems.length,
                        "Saldo setelah pemakaian tercatat",
                        "receipt",
                      ],
                      [
                        "Supplier",
                        inventory.suppliers.length,
                        "Mitra yang sudah dicatat",
                        "people",
                      ],
                    ].map(([label, count, detail, icon]) => (
                      <article className="admin-stat" key={label}>
                        <div>
                          <span>{label}</span>
                          <Icon name={String(icon)} />
                        </div>
                        <strong>{count}</strong>
                        <small>{detail}</small>
                      </article>
                    ))}
                  </div>
                  <div className="admin-dashboard-grid">
                    <section className="admin-card">
                      <div className="admin-card-heading">
                        <h2>Perlu perhatian</h2>
                        <span className="admin-pill">Persediaan</span>
                      </div>
                      <div className="admin-attention">
                        <strong>
                          {zeroItems.length} barang tanpa stok masuk
                        </strong>
                        <p>
                          {zeroItems.length
                            ? zeroItems
                                .slice(0, 3)
                                .map((item) => item.name)
                                .join(", ")
                            : "Tidak ada barang bersaldo nol. Jika master masih kosong, tambahkan barang terlebih dahulu."}
                        </p>
                        <Link href="/admin/persediaan">
                          Periksa persediaan →
                        </Link>
                      </div>
                      <div className="admin-attention">
                        <strong>
                          {summary
                            ? `${summary.expiringCount} batch jatuh tempo ≤ 30 hari · ${summary.expiredCount} melewati tanggal`
                            : "Informasi kedaluwarsa belum tersedia"}
                        </strong>
                        <p>
                          Berdasarkan tanggal batch penerimaan, bukan sisa
                          fisik. Pemakaian stok belum dicatat.
                        </p>
                        {summaryError && <p role="alert">{summaryError}</p>}
                        {summary?.expiring.map((entry) => (
                          <div className="admin-expiry" key={entry.id}>
                            <span>
                              {entry.item.name}
                              <small>Batch {entry.batch}</small>
                            </span>
                            <time>{entry.expiresAt?.slice(0, 10)}</time>
                          </div>
                        ))}
                      </div>
                    </section>
                    <section className="admin-card admin-quick">
                      <span className="admin-eyebrow">MULAI DARI SINI</span>
                      <h2>
                        Pencatatan yang rapi,
                        <br />
                        operasional lebih tenang.
                      </h2>
                      <p>
                        Catat setiap batch agar jumlah, biaya, dan tanggalnya
                        mudah ditelusuri.
                      </p>
                      <Link href="/admin/penerimaan">
                        Catat penerimaan <span>↗</span>
                      </Link>
                      <Link href="/admin/penerimaan?jenis=OPENING">
                        Masukkan saldo awal <span>↗</span>
                      </Link>
                      <Link href="/admin/bahan">
                        Tambah barang <span>↗</span>
                      </Link>
                    </section>
                  </div>
                  <div className="admin-dashboard-grid">
                    <section className="admin-card">
                      <div className="admin-card-heading">
                        <h2>Penerimaan terbaru</h2>
                        <Link href="/admin/penerimaan">Lihat semua →</Link>
                      </div>
                      {inventory.entries.length ? (
                        <ul className="admin-recent">
                          {inventory.entries.slice(0, 5).map((entry) => (
                            <li key={entry.id}>
                              <span className="admin-list-icon">
                                <Icon name="receipt" />
                              </span>
                              <div>
                                <strong>{entry.item.name}</strong>
                                <small>
                                  {entry.occurredAt.slice(0, 10)} ·{" "}
                                  {entry.batch} ·{" "}
                                  {entry.supplier?.name ?? "Saldo awal"}
                                </small>
                              </div>
                              <span>
                                {entry.quantity} {entry.item.unit.code}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="admin-empty">
                          <Icon name="receipt" />
                          <h3>Belum ada penerimaan</h3>
                          <p>
                            Mulai dengan saldo awal atau catat pembelian
                            pertama.
                          </p>
                        </div>
                      )}
                    </section>
                    <section className="admin-card">
                      <div className="admin-card-heading">
                        <h2>Aktivitas terbaru</h2>
                        <Link href="/admin/audit">Lihat semua →</Link>
                      </div>
                      <ol className="admin-timeline">
                        {audit.slice(0, 5).map((entry) => (
                          <li key={entry.id}>
                            <strong>
                              {actionNames[entry.action] ?? entry.action}
                            </strong>
                            <time>
                              {entry.createdAt.slice(0, 10)} ·{" "}
                              {entry.createdAt.slice(11, 16)} UTC
                            </time>
                          </li>
                        ))}
                      </ol>
                      {!audit.length && <p>Belum ada aktivitas tercatat.</p>}
                    </section>
                  </div>
                </>
              )}
              {[
                "katalog",
                "resep",
                "produksi",
                "pengemasan",
                "pesanan",
                "laporan",
              ].includes(section) && (
                <OperationsPanel
                  key={section}
                  section={section}
                  items={inventory.items}
                  onUnauthorized={() => {
                    clearPrivateData();
                    setAuth("login");
                  }}
                />
              )}
              {section === "persediaan" && (
                <section className="admin-card">
                  <h2>Saldo bahan & kemasan</h2>
                  <p>
                    Jumlah setelah pemakaian tercatat. Biaya masuk bukan laba,
                    arus kas, atau valuasi HPP.
                  </p>
                  <div className="admin-filters">
                    <label>
                      Cari barang
                      <input
                        type="search"
                        placeholder="Nama barang atau SKU…"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                      />
                    </label>
                    <label>
                      Tampilkan
                      <Dropdown
                        label="Tampilkan"
                        value={filter}
                        onValueChange={setFilter}
                        options={[
                          { value: "ALL", label: "Semua barang" },
                          { value: "MATERIAL", label: "Bahan" },
                          { value: "PACKAGING", label: "Kemasan" },
                          { value: "ZERO", label: "Saldo nol" },
                        ]}
                      />
                    </label>
                    <span>{filtered.length} barang</span>
                  </div>
                  <DataList
                    key={`${search}-${filter}`}
                    label="persediaan"
                    hideSearch
                    items={filtered}
                    columns={[
                      {
                        id: "name",
                        label: "Barang / SKU",
                        value: (item) => item.name,
                        cell: (item) => (
                          <>
                            <strong>{item.name}</strong>
                            <small>{item.sku}</small>
                          </>
                        ),
                      },
                      {
                        id: "kind",
                        label: "Jenis",
                        value: (item) => item.kind,
                        cell: (item) => (
                          <span className="admin-pill">
                            {item.kind === "MATERIAL" ? "Bahan" : "Kemasan"}
                          </span>
                        ),
                      },
                      {
                        id: "quantity",
                        label: "Jumlah",
                        numeric: true,
                        value: (item) => Number(item.quantity),
                        cell: (item) => `${item.quantity} ${item.unit.code}`,
                      },
                      {
                        id: "cost",
                        label: "Biaya masuk",
                        numeric: true,
                        value: (item) => Number(item.incomingCost),
                        cell: (item) => money(item.incomingCost),
                      },
                    ]}
                    searchText={(item) =>
                      `${item.name} ${item.sku} ${item.kind}`
                    }
                  >
                    {(pageItems) => (
                      <>
                        <div className="admin-table">
                          <table>
                            <caption>Saldo bahan dan kemasan</caption>
                            <thead>
                              <tr>
                                <th>Barang / SKU</th>
                                <th>Jenis</th>
                                <th>Jumlah</th>
                                <th>Biaya masuk</th>
                              </tr>
                            </thead>
                            <tbody>
                              {pageItems.map((item) => (
                                <tr key={item.id}>
                                  <td>
                                    <strong>{item.name}</strong>
                                    <small>{item.sku}</small>
                                  </td>
                                  <td>
                                    <span className="admin-pill">
                                      {item.kind === "MATERIAL"
                                        ? "Bahan"
                                        : "Kemasan"}
                                    </span>
                                  </td>
                                  <td>
                                    {item.quantity} {item.unit.code}
                                  </td>
                                  <td>{money(item.incomingCost)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div className="admin-stock-cards">
                          {pageItems.map((item) => (
                            <article key={item.id}>
                              <strong>{item.name}</strong>
                              <small>
                                {item.sku} ·{" "}
                                {item.kind === "MATERIAL" ? "Bahan" : "Kemasan"}
                              </small>
                              <div>
                                <span>
                                  {item.quantity} {item.unit.code}
                                </span>
                                <span>{money(item.incomingCost)}</span>
                              </div>
                            </article>
                          ))}
                        </div>
                      </>
                    )}
                  </DataList>
                  {!filtered.length && (
                    <div className="admin-empty">
                      <h3>
                        {inventory.items.length
                          ? "Tidak ada barang yang cocok"
                          : "Mulai dari master barang"}
                      </h3>
                      <p>
                        {inventory.items.length
                          ? "Ubah pencarian atau filter."
                          : "Tambahkan satuan dan barang sebelum mencatat stok."}
                      </p>
                      <Link href="/admin/bahan">Buka bahan & kemasan →</Link>
                    </div>
                  )}
                </section>
              )}
              {["satuan", "supplier", "bahan"].includes(section) && (
                <div className="admin-master-grid">
                  <section className="admin-card">
                    <h2>
                      {section === "satuan"
                        ? "Satuan dasar"
                        : section === "supplier"
                          ? "Daftar supplier"
                          : "Barang terdaftar"}
                    </h2>
                    <DataList<Unit | Supplier | Item>
                      key={section}
                      label={title.toLowerCase()}
                      items={
                        section === "satuan"
                          ? inventory.units
                          : section === "supplier"
                            ? inventory.suppliers
                            : inventory.items
                      }
                      columns={[
                        {
                          id: "name",
                          label: section === "satuan" ? "Kode / Nama" : "Nama",
                          value: (row) => row.name,
                          cell: (row) => (
                            <>
                              <strong>
                                {"code" in row ? row.code : row.name}
                              </strong>
                              {"code" in row && <small>{row.name}</small>}
                            </>
                          ),
                        },
                        {
                          id: "detail",
                          label:
                            section === "supplier" ? "Kontak" : "Keterangan",
                          value: (row) =>
                            "sku" in row
                              ? `${row.sku} · ${row.unit.code}`
                              : "contact" in row
                                ? (row.contact ?? "—")
                                : "Satuan dasar",
                        },
                      ]}
                    >
                      {(pageItems) => (
                        <ul className="admin-master-list">
                          {section === "satuan"
                            ? (pageItems as Unit[]).map((unit) => (
                                <li key={unit.id}>
                                  <strong>{unit.code}</strong>
                                  <span>{unit.name}</span>
                                </li>
                              ))
                            : section === "supplier"
                              ? (pageItems as Supplier[]).map((supplier) => (
                                  <li key={supplier.id}>
                                    <strong>{supplier.name}</strong>
                                    <span>
                                      {supplier.contact ?? "Kontak belum diisi"}
                                    </span>
                                  </li>
                                ))
                              : (pageItems as Item[]).map((item) => (
                                  <li key={item.id}>
                                    <strong>{item.name}</strong>
                                    <span>
                                      {item.sku} · {item.unit.code}
                                    </span>
                                  </li>
                                ))}
                        </ul>
                      )}
                    </DataList>
                    {!(section === "satuan"
                      ? inventory.units.length
                      : section === "supplier"
                        ? inventory.suppliers.length
                        : inventory.items.length) && (
                      <p className="admin-empty">
                        Belum ada data. Gunakan form untuk menambahkan.
                      </p>
                    )}
                  </section>
                  <section className="admin-card">
                    <h2>
                      Tambah{" "}
                      {section === "satuan"
                        ? "satuan"
                        : section === "supplier"
                          ? "supplier"
                          : "barang"}
                    </h2>
                    {section === "satuan" ? (
                      <>
                        <p>
                          Bahan menggunakan gram (g) atau pcs, kemasan
                          menggunakan pcs. Tidak ada konversi otomatis.
                        </p>
                        <form
                          onSubmit={(event) => {
                            const form = event.currentTarget;
                            const code = new FormData(form).get("code");
                            (
                              form.elements.namedItem(
                                "dimension",
                              ) as HTMLInputElement
                            ).value = code === "g" ? "MASS" : "COUNT";
                            void save(event, "units");
                          }}
                        >
                          <label>
                            Kode
                            <Dropdown
                              label="Kode"
                              name="code"
                              defaultValue="g"
                              options={[
                                { value: "g", label: "g — Gram" },
                                { value: "pcs", label: "pcs — Buah" },
                              ]}
                            />
                          </label>
                          <input
                            type="hidden"
                            name="dimension"
                            defaultValue="MASS"
                          />
                          <label>
                            Nama
                            <input name="name" required maxLength={160} />
                          </label>
                          <button disabled={busy}>Tambah satuan</button>
                        </form>
                      </>
                    ) : section === "supplier" ? (
                      <form onSubmit={(event) => save(event, "suppliers")}>
                        <label>
                          Nama supplier
                          <input name="name" required maxLength={160} />
                        </label>
                        <label>
                          Kontak (opsional)
                          <input name="contact" maxLength={500} />
                        </label>
                        <button disabled={busy}>Tambah supplier</button>
                      </form>
                    ) : (
                      <>
                        <p>Gunakan SKU unik agar barang mudah ditelusuri.</p>
                        <form onSubmit={(event) => save(event, "items")}>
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
                            <Dropdown
                              label="Jenis"
                              name="kind"
                              defaultValue="MATERIAL"
                              options={[
                                { value: "MATERIAL", label: "Bahan (g / pcs)" },
                                { value: "PACKAGING", label: "Kemasan (pcs)" },
                              ]}
                            />
                          </label>
                          <label>
                            Satuan
                            <Dropdown
                              label="Satuan"
                              name="unitId"
                              required
                              placeholder="Pilih satuan"
                              disabled={!inventory.units.length}
                              options={inventory.units.map((unit) => ({
                                value: unit.id,
                                label: unit.code,
                              }))}
                            />
                          </label>
                          {!inventory.units.length && (
                            <p>
                              Tambahkan{" "}
                              <Link href="/admin/satuan">satuan dasar</Link>{" "}
                              terlebih dahulu.
                            </p>
                          )}
                          <button disabled={busy || !inventory.units.length}>
                            Tambah barang
                          </button>
                        </form>
                      </>
                    )}
                  </section>
                </div>
              )}
              {section === "penerimaan" && (
                <>
                  <section className="admin-card">
                    <h2>Penerimaan & saldo awal</h2>
                    <p>
                      Satu transaksi untuk satu barang/batch. Periksa sebelum
                      menyimpan: transaksi belum bisa dibatalkan.
                    </p>
                    <form
                      className="admin-stock-form"
                      onSubmit={(event) => save(event, "stock")}
                    >
                      <input
                        type="hidden"
                        name="requestId"
                        defaultValue={crypto.randomUUID()}
                      />
                      <label>
                        Jenis transaksi
                        <Dropdown
                          label="Jenis transaksi"
                          name="kind"
                          value={kind}
                          onValueChange={setKindOverride}
                          options={[
                            { value: "RECEIPT", label: "Penerimaan pembelian" },
                            { value: "OPENING", label: "Saldo awal" },
                          ]}
                        />
                      </label>
                      <label>
                        Barang
                        <Dropdown
                          label="Barang"
                          name="itemId"
                          value={itemId}
                          onValueChange={setItemId}
                          required
                          searchable
                          placeholder="Pilih barang"
                          disabled={!inventory.items.length}
                          options={inventory.items.map((item) => ({
                            value: item.id,
                            label: `${item.name} (${item.unit.code})`,
                            keywords: item.sku,
                          }))}
                        />
                      </label>
                      {kind === "RECEIPT" && (
                        <label>
                          Supplier
                          <Dropdown
                            label="Supplier"
                            name="supplierId"
                            required
                            searchable
                            placeholder="Pilih supplier"
                            options={inventory.suppliers.map((supplier) => ({
                              value: supplier.id,
                              label: supplier.name,
                            }))}
                          />
                        </label>
                      )}
                      <label>
                        Jumlah dalam satuan dasar
                        <input
                          name="quantity"
                          inputMode="decimal"
                          pattern={
                            selected?.unit.code === "pcs"
                              ? "[0-9]+"
                              : "[0-9]+([.][0-9]{1,3})?"
                          }
                          required
                        />
                        <small>
                          {selected
                            ? `Satuan: ${selected.unit.code}. ${selected.unit.code === "g" ? "1 kg = 1.000 g; gunakan titik untuk desimal." : "Isi dengan bilangan bulat."}`
                            : "Pilih barang untuk melihat satuannya."}
                        </small>
                      </label>
                      <label>
                        Total biaya batch (Rp)
                        <input
                          name="totalCost"
                          inputMode="decimal"
                          pattern="[0-9]+([.][0-9]{1,2})?"
                          required
                        />
                        <small>
                          Nilai seluruh batch, bukan harga per gram. Contoh:
                          150000.50
                        </small>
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
                        Catatan (opsional)
                        <input name="note" maxLength={500} />
                      </label>
                      <div className="admin-form-action">
                        <button disabled={busy || !inventory.items.length}>
                          Periksa stok masuk
                        </button>
                        <small>
                          Anda akan memeriksa ringkasan sebelum menyimpan.
                        </small>
                      </div>
                    </form>
                    {!inventory.items.length && (
                      <p>
                        Tambahkan <Link href="/admin/bahan">barang</Link>{" "}
                        terlebih dahulu.
                      </p>
                    )}
                  </section>
                  <section className="admin-card admin-history">
                    <h2>Riwayat transaksi</h2>
                    <DataList<Entry>
                      label="transaksi"
                      endpoint="/api/admin/lists/receipts"
                      columns={[
                        {
                          id: "occurredAt",
                          label: "Tanggal / Jenis",
                          value: (e) => e.occurredAt,
                          cell: (e) => (
                            <>
                              {e.occurredAt.slice(0, 10)}
                              <small>
                                {e.kind === "OPENING"
                                  ? "Saldo awal"
                                  : "Pembelian"}
                              </small>
                            </>
                          ),
                        },
                        {
                          id: "item",
                          label: "Barang / Batch",
                          value: (e) => e.item.name,
                          cell: (e) => (
                            <>
                              <strong>{e.item.name}</strong>
                              <small>
                                {e.batch} · {e.supplier?.name ?? "—"}
                              </small>
                            </>
                          ),
                        },
                        {
                          id: "quantity",
                          label: "Jumlah",
                          numeric: true,
                          value: (e) => Number(e.quantity),
                          cell: (e) => `${e.quantity} ${e.item.unit.code}`,
                        },
                        {
                          id: "totalCost",
                          label: "Biaya",
                          numeric: true,
                          value: (e) => Number(e.totalCost),
                          cell: (e) => money(e.totalCost),
                        },
                        {
                          id: "reference",
                          label: "Referensi / Kedaluwarsa",
                          value: (e) => e.reference,
                          cell: (e) => (
                            <>
                              {e.reference}
                              <small>{e.expiresAt?.slice(0, 10) ?? "—"}</small>
                            </>
                          ),
                        },
                      ]}
                      revision={inventory.entries}
                      onUnauthorized={() => {
                        clearPrivateData();
                        setAuth("login");
                      }}
                    >
                      {(pageEntries) => (
                        <div className="admin-table admin-table-always">
                          <table>
                            <caption>Riwayat stok masuk</caption>
                            <thead>
                              <tr>
                                <th>Tanggal / Jenis</th>
                                <th>Barang / Batch</th>
                                <th>Jumlah</th>
                                <th>Biaya</th>
                                <th>Kedaluwarsa / Referensi</th>
                              </tr>
                            </thead>
                            <tbody>
                              {pageEntries.map((entry) => (
                                <tr key={entry.id}>
                                  <td>
                                    {entry.occurredAt.slice(0, 10)}
                                    <small>
                                      {entry.kind === "OPENING"
                                        ? "Saldo awal"
                                        : "Pembelian"}
                                    </small>
                                  </td>
                                  <td>
                                    {entry.item.name} / {entry.batch}
                                    <small>{entry.supplier?.name}</small>
                                  </td>
                                  <td>
                                    {entry.quantity} {entry.item.unit.code}
                                  </td>
                                  <td>{money(entry.totalCost)}</td>
                                  <td>
                                    {entry.expiresAt?.slice(0, 10) ?? "—"}
                                    <small>{entry.reference}</small>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </DataList>
                  </section>
                </>
              )}
              {section === "audit" && (
                <section className="admin-card">
                  <h2>Riwayat aktivitas</h2>
                  <p>
                    Riwayat dipertahankan untuk penelusuran; tidak ada kontrol
                    penghapusan.
                  </p>
                  <DataList<Audit>
                    label="aktivitas audit"
                    endpoint="/api/admin/lists/audit"
                    columns={[
                      {
                        id: "createdAt",
                        label: "Waktu (UTC)",
                        value: (e) => e.createdAt,
                        cell: (e) => e.createdAt.replace("T", " ").slice(0, 19),
                      },
                      {
                        id: "action",
                        label: "Aktivitas",
                        value: (e) => e.action,
                        cell: (e) => (
                          <>
                            <strong>{actionNames[e.action] ?? e.action}</strong>
                            <small>{e.action}</small>
                          </>
                        ),
                      },
                      {
                        id: "actorId",
                        label: "Pelaku",
                        value: (e) => e.actorId,
                      },
                      {
                        id: "entityId",
                        label: "Entitas",
                        value: (e) => e.entityId,
                      },
                    ]}
                    revision={audit}
                    onUnauthorized={() => {
                      clearPrivateData();
                      setAuth("login");
                    }}
                  >
                    {(pageAudit) => (
                      <ol className="admin-audit">
                        {pageAudit.map((entry) => (
                          <li key={entry.id}>
                            <div>
                              <strong>
                                {actionNames[entry.action] ?? entry.action}
                              </strong>
                              <span className="admin-pill">{entry.action}</span>
                            </div>
                            <time>
                              {entry.createdAt.slice(0, 10)} ·{" "}
                              {entry.createdAt.slice(11, 19)} UTC
                            </time>
                            <details>
                              <summary>Detail penelusuran</summary>
                              <p>
                                Pelaku: {entry.actorId}
                                <br />
                                Entitas: {entry.entityId}
                              </p>
                            </details>
                          </li>
                        ))}
                      </ol>
                    )}
                  </DataList>
                  {!audit.length && <p>Belum ada aktivitas.</p>}
                </section>
              )}
              <p className="admin-scope-note">
                Saldo memperhitungkan pemakaian produksi, pengemasan, dan
                penyerahan yang tercatat. Ringkasan biaya bukan laporan laba
                akuntansi.
              </p>
            </>
          )}
        </div>
      </main>
      <Dialog.Root
        open={Boolean(review)}
        onOpenChange={(open) => {
          if (!open && !busy) setReview(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="admin-review-overlay" />
          <Dialog.Content className="admin-review">
            <Dialog.Title>Periksa stok masuk</Dialog.Title>
            <Dialog.Description>
              Pastikan data sesuai nota atau hitung fisik. Transaksi yang
              disimpan belum bisa dibatalkan.
            </Dialog.Description>
            {review && (
              <dl>
                {[
                  [
                    "Barang",
                    inventory.items.find(
                      (item) => item.id === review.body.itemId,
                    )?.name,
                  ],
                  [
                    "Jenis",
                    review.body.kind === "OPENING" ? "Saldo awal" : "Pembelian",
                  ],
                  [
                    "Supplier",
                    inventory.suppliers.find(
                      (supplier) => supplier.id === review.body.supplierId,
                    )?.name ?? "—",
                  ],
                  [
                    "Jumlah",
                    `${review.body.quantity} ${selected?.unit.code ?? ""}`,
                  ],
                  ["Biaya batch", money(String(review.body.totalCost))],
                  ["Batch", review.body.batch],
                  ["Tanggal masuk", review.body.occurredAt],
                  ["Kedaluwarsa", review.body.expiresAt ?? "—"],
                  ["Referensi", review.body.reference],
                  ["Catatan", review.body.note ?? "—"],
                ].map(([label, value]) => (
                  <div key={String(label)}>
                    <dt>{String(label)}</dt>
                    <dd>{String(value ?? "—")}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div role="status">{message}</div>
            <div className="admin-review-actions">
              <Dialog.Close disabled={busy}>Kembali edit</Dialog.Close>
              <button
                disabled={busy}
                onClick={() => {
                  if (review) void persist(review.form, review.body, "stock");
                }}
              >
                {busy ? "Menyimpan…" : "Simpan stok masuk"}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
