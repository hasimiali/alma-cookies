"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Dropdown } from "@/components/ui/dropdown";
import { DataList } from "./data-list";
import {
  initialCatalog,
  quote,
  rupiah,
  type Catalog,
  type Selection,
} from "@/lib/catalog";

type Item = { id: string; name: string; kind: string; unit: { code: string } };
type Event = {
  id: string;
  kind: string;
  data: Record<string, unknown>;
  createdAt: string;
};
type Props = { section: string; items: Item[]; onUnauthorized: () => void };
type Ingredient = { itemId: string; quantity: string };
async function request(path: string, body?: unknown) {
  const res = await fetch(`/api/admin/operations${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers:
      body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
  });
  const data = await res.json();
  if (!res.ok) {
    const error = new Error(data.message ?? "Permintaan gagal") as Error & {
      status: number;
    };
    error.status = res.status;
    throw error;
  }
  return data;
}
export function OperationsPanel({ section, items, onUnauthorized }: Props) {
  const reviewTrigger = useRef<HTMLElement | null>(null);
  const [catalog, setCatalog] = useState<Catalog>(initialCatalog);
  const [published, setPublished] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [cookie, setCookie] = useState("cookie-7");
  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { itemId: "", quantity: "" },
  ]);
  const [recipe, setRecipe] = useState("");
  const [variant, setVariant] = useState("");
  const [packaging, setPackaging] = useState("");
  const [mode, setMode] = useState<Selection["mode"]>("jar");
  const [container, setContainer] = useState("hexa");
  const [cookies, setCookies] = useState<string[]>([]);
  const [lines, setLines] = useState<Selection[]>([]);
  const [selectedOrder, setSelectedOrder] = useState("");
  const [status, setStatus] = useState("CONFIRMED");
  const [parcelMappings, setParcelMappings] = useState<Record<string, string>>(
    {},
  );
  const [review, setReview] = useState<{
    kind: string;
    data: unknown;
    requestId: string;
    form?: HTMLFormElement;
  } | null>(null);
  const [catalogText, setCatalogText] = useState("");
  async function refresh() {
    const data = await request("");
    setEvents(data.events);
    setPublished(Boolean(data.catalog));
    if (data.catalog) setCatalog(data.catalog);
  }
  function fail(error: unknown) {
    if ((error as { status?: number }).status === 401) onUnauthorized();
    setMessage(error instanceof Error ? error.message : "Permintaan gagal");
  }
  useEffect(() => {
    let active = true;
    request("")
      .then((data) => {
        if (active) {
          setEvents(data.events);
          setPublished(Boolean(data.catalog));
          if (data.catalog) setCatalog(data.catalog);
        }
      })
      .catch((error) => {
        if (active) fail(error);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function submit(event: FormEvent<HTMLFormElement>, kind: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    let data: unknown;
    if (kind === "RECIPE") data = { ...values, cookieId: cookie, ingredients };
    else if (kind === "PRODUCTION") data = { ...values, recipeId: recipe };
    else if (kind === "PACKING")
      data = {
        ...values,
        variantId: variant,
        packagingItemId: packaging,
        quantity: Number(values.quantity),
      };
    else if (kind === "ORDER")
      data = {
        ...values,
        selections: lines,
        shipping: values.shipping === "" ? undefined : values.shipping,
      };
    else
      data = {
        orderId: selectedOrder,
        status,
        parcelPackaging: Object.entries(parcelMappings).map(
          ([parcelId, itemId]) => ({ parcelId, itemId }),
        ),
      };
    setMessage("");
    setReview({ kind, data, requestId: crypto.randomUUID(), form });
  }
  async function save() {
    if (!review) return;
    setBusy(true);
    setMessage("");
    try {
      await request(
        review.kind === "CATALOG" ? "/catalog" : "",
        review.kind === "CATALOG"
          ? { requestId: review.requestId, catalog: review.data }
          : {
              requestId: review.requestId,
              kind: review.kind,
              data: review.data,
            },
      );
      setReview(null);
      setMessage("Tersimpan. Jangan mengirim ulang transaksi.");
      try {
        await refresh();
      } catch {
        setMessage(
          "Tersimpan, tetapi daftar gagal diperbarui. Muat ulang sebelum transaksi berikutnya.",
        );
      }
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  }
  const materialOptions = items
    .filter((i) => i.kind === "MATERIAL")
    .map((i) => ({ value: i.id, label: `${i.name} (${i.unit.code})` }));
  const packagingOptions = items
    .filter((i) => i.kind === "PACKAGING")
    .map((i) => ({ value: i.id, label: i.name }));
  const recipes = events.filter((e) => e.kind === "RECIPE");
  const orders = events.filter((e) => e.kind === "ORDER");
  const order = orders.find((e) => e.id === selectedOrder);
  const orderSelections = (order?.data.selections ?? []) as Selection[];
  const jars =
    mode === "jar"
      ? [container]
      : (catalog.parcels.find((p) => p.id === container)?.jars ?? []);
  const candidate: Selection = { mode, container, cookies, quantity: 1 };
  let candidateValid = false;
  try {
    quote(catalog, candidate);
    candidateValid = true;
  } catch {}
  const currentStatus = (id: string) =>
    String(
      events
        .filter((e) => e.kind === "ORDER_STATUS" && e.data.orderId === id)
        .at(-1)?.data.status ?? "DRAFT",
    );
  return (
    <div
      onClickCapture={(event) => {
        const target = event.target as HTMLElement;
        const button = target.closest("button");
        if (button && !button.closest('[role="dialog"]'))
          reviewTrigger.current = button;
      }}
    >
      <div role="status" className="admin-message has-message">
        {message ||
          "Operasional memakai batch nyata. Tinjau data sebelum menyimpan; transaksi tidak dapat dihapus."}
      </div>
      {!published && (
        <p role="alert">
          Katalog belum diterbitkan ke backend. Buka Katalog & parcel dan
          terbitkan data awal sebelum mencatat produksi atau pesanan.
        </p>
      )}
      {section === "katalog" && (
        <section className="admin-card">
          <h2>Katalog & parcel</h2>
          <p>
            Data awal 2026: {initialCatalog.cookies.length} kue,{" "}
            {initialCatalog.variants.length} kombinasi valid,{" "}
            {initialCatalog.parcels.length} paket. Harga/netto meragukan
            ditahan. Resep dan HPP tidak termasuk data publik.
          </p>
          <p>
            Katalog backend:{" "}
            {published ? "Sudah diterbitkan" : "Belum diterbitkan"}. Publikasi
            mengganti katalog publik, bukan stok.
          </p>
          <button
            disabled={busy || published}
            onClick={() =>
              setReview({
                kind: "CATALOG",
                data: initialCatalog,
                requestId: crypto.randomUUID(),
              })
            }
          >
            Tinjau katalog awal 2026
          </button>
          <details>
            <summary>Edit katalog terstruktur</summary>
            <p>
              Gunakan ID stabil. Harga dalam rupiah bulat, netto gram. Paket
              berisi daftar ID toples tetap. Simpan salinan sebelum perubahan.
            </p>
            <button
              onClick={() => setCatalogText(JSON.stringify(catalog, null, 2))}
            >
              Muat katalog ke editor
            </button>
            <label>
              Dokumen katalog publik
              <textarea
                rows={18}
                value={catalogText}
                onChange={(e) => setCatalogText(e.target.value)}
              />
            </label>
            <button
              disabled={busy || !catalogText}
              onClick={() => {
                try {
                  setReview({
                    kind: "CATALOG",
                    data: JSON.parse(catalogText),
                    requestId: crypto.randomUUID(),
                  });
                } catch {
                  setMessage("JSON tidak valid");
                }
              }}
            >
              Tinjau perubahan katalog
            </button>
          </details>
          <DataList
            label="varian katalog"
            columns={[
              {
                id: "cookie",
                label: "Kue",
                value: (v) =>
                  catalog.cookies.find((c) => c.id === v.cookieId)?.name ??
                  v.cookieId,
              },
              {
                id: "jar",
                label: "Toples",
                value: (v) =>
                  catalog.jars.find((j) => j.id === v.jarId)?.name ?? v.jarId,
              },
              {
                id: "grams",
                label: "Netto",
                numeric: true,
                value: (v) => v.grams,
                cell: (v) => `${v.grams} g`,
              },
              {
                id: "price",
                label: "Harga jual",
                numeric: true,
                value: (v) => v.price,
                cell: (v) => rupiah(v.price),
              },
            ]}
            items={catalog.variants}
            searchText={(v) =>
              `${catalog.cookies.find((c) => c.id === v.cookieId)?.name} ${catalog.jars.find((j) => j.id === v.jarId)?.name} ${v.grams} ${v.price}`
            }
          >
            {(variants) => (
              <div className="admin-table admin-table-always">
                <table>
                  <caption>Harga jual dan netto per kombinasi</caption>
                  <thead>
                    <tr>
                      <th>Kue</th>
                      <th>Toples</th>
                      <th>Netto</th>
                      <th>Harga</th>
                    </tr>
                  </thead>
                  <tbody>
                    {variants.map((v) => (
                      <tr key={v.id}>
                        <td>
                          {
                            catalog.cookies.find((c) => c.id === v.cookieId)
                              ?.name
                          }
                        </td>
                        <td>
                          {catalog.jars.find((j) => j.id === v.jarId)?.name}
                        </td>
                        <td>{v.grams} g</td>
                        <td>{rupiah(v.price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </DataList>
          <h3>Struktur parcel</h3>
          <DataList
            label="parcel"
            columns={[
              { id: "name", label: "Parcel", value: (p) => p.name },
              {
                id: "jars",
                label: "Jumlah toples",
                numeric: true,
                value: (p) => p.jars.length,
              },
              {
                id: "packaging",
                label: "Kemasan luar",
                numeric: true,
                value: (p) => p.packagingPrice,
                cell: (p) => rupiah(p.packagingPrice),
              },
            ]}
            items={catalog.parcels}
            searchText={(p) => `${p.name} ${p.packagingPrice}`}
          >
            {(parcels) =>
              parcels.map((p) => (
                <article key={p.id}>
                  <strong>{p.name}</strong>
                  <p>
                    {p.jars.length} toples · Kemasan {rupiah(p.packagingPrice)}
                  </p>
                </article>
              ))
            }
          </DataList>
        </section>
      )}
      {section === "resep" && (
        <div className="admin-master-grid">
          <section className="admin-card">
            <h2>Versi resep</h2>
            <p>Resep baru tidak menimpa versi yang pernah dipakai produksi.</p>
            <DataList<Event>
              label="resep"
              endpoint="/api/admin/operations/history?kind=RECIPE"
              columns={[
                {
                  id: "name",
                  label: "Versi resep",
                  value: (e) => String(e.data.name),
                  cell: (e) => (
                    <>
                      <strong>{String(e.data.name)}</strong>
                      <small>{e.id}</small>
                    </>
                  ),
                },
                {
                  id: "yieldGrams",
                  label: "Hasil acuan",
                  numeric: true,
                  value: (e) => Number(e.data.yieldGrams),
                  cell: (e) => `${e.data.yieldGrams} g`,
                },
                {
                  id: "createdAt",
                  label: "Dicatat",
                  value: (e) => e.createdAt,
                  cell: (e) => e.createdAt.slice(0, 10),
                },
              ]}
              revision={events}
              onUnauthorized={onUnauthorized}
            >
              {(rows) =>
                rows.map((e) => (
                  <article key={e.id}>
                    <strong>{String(e.data.name)}</strong>
                    <p>
                      Hasil acuan: {String(e.data.yieldGrams)} g · {e.id}
                    </p>
                  </article>
                ))
              }
            </DataList>
          </section>
          <section className="admin-card">
            <h2>Catat resep</h2>
            <form onSubmit={(e) => submit(e, "RECIPE")}>
              <label>
                Kue
                <Dropdown
                  label="Kue resep"
                  value={cookie}
                  onValueChange={setCookie}
                  options={catalog.cookies.map((c) => ({
                    value: c.id,
                    label: c.name,
                  }))}
                />
              </label>
              <label>
                Nama versi resep
                <input name="name" required maxLength={160} />
              </label>
              <label>
                Hasil resep acuan (g)
                <input
                  name="yieldGrams"
                  required
                  inputMode="decimal"
                  pattern="[0-9]+([.][0-9]{1,3})?"
                />
              </label>
              {ingredients.map((v, i) => (
                <fieldset key={i}>
                  <legend>Bahan {i + 1}</legend>
                  <Dropdown
                    label={`Bahan resep ${i + 1}`}
                    searchable
                    value={v.itemId}
                    onValueChange={(itemId) =>
                      setIngredients((old) =>
                        old.map((x, j) => (j === i ? { ...x, itemId } : x)),
                      )
                    }
                    options={materialOptions}
                    required
                  />
                  <label>
                    Jumlah dalam satuan dasar
                    <input
                      required
                      value={v.quantity}
                      onChange={(e) =>
                        setIngredients((old) =>
                          old.map((x, j) =>
                            j === i ? { ...x, quantity: e.target.value } : x,
                          ),
                        )
                      }
                      pattern="[0-9]+([.][0-9]{1,3})?"
                    />
                  </label>
                  {ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setIngredients((old) => old.filter((_, j) => j !== i))
                      }
                    >
                      Hapus bahan
                    </button>
                  )}
                </fieldset>
              ))}
              <button
                type="button"
                onClick={() =>
                  setIngredients((old) => [
                    ...old,
                    { itemId: "", quantity: "" },
                  ])
                }
              >
                + Bahan
              </button>
              <small>
                Gunakan satuan dasar barang: gram atau pcs bulat. Jangan gunakan
                perkiraan konversi telur atau kemasan bahan.
              </small>
              <button disabled={busy || !published}>Tinjau resep</button>
            </form>
          </section>
        </div>
      )}
      {section === "produksi" && (
        <section className="admin-card">
          <h2>Produksi dari bahan</h2>
          <p>
            Bahan dikurangi FIFO dari batch layak pakai. Stok tidak cukup akan
            menolak seluruh transaksi. Biaya bahan dan overhead disimpan pada
            batch.
          </p>
          <form
            className="admin-stock-form"
            onSubmit={(e) => submit(e, "PRODUCTION")}
          >
            <label>
              Versi resep
              <Dropdown
                label="Versi resep"
                searchable
                required
                value={recipe}
                onValueChange={setRecipe}
                options={recipes.map((e) => ({
                  value: e.id,
                  label: String(e.data.name),
                }))}
              />
            </label>
            <label>
              Pengali resep
              <input
                name="multiplier"
                required
                defaultValue="1"
                pattern="[0-9]+([.][0-9]{1,3})?"
              />
            </label>
            <label>
              Hasil aktual (g)
              <input
                name="yieldGrams"
                required
                pattern="[0-9]+([.][0-9]{1,3})?"
              />
            </label>
            <label>
              Total overhead batch (Rp)
              <input
                name="overhead"
                required
                defaultValue="0"
                pattern="[0-9]+([.][0-9]{1,2})?"
              />
              <small>
                Tenaga kerja, energi, dan biaya lain aktual. Tidak termasuk
                bahan.
              </small>
            </label>
            <label>
              Kode batch
              <input name="batch" required maxLength={160} />
            </label>
            <label>
              Tanggal produksi
              <input name="occurredAt" type="date" required />
            </label>
            <label>
              Kedaluwarsa
              <input name="expiresAt" type="date" required />
            </label>
            <button disabled={busy || !published || !recipes.length}>
              Tinjau produksi
            </button>
          </form>
        </section>
      )}
      {section === "pengemasan" && (
        <section className="admin-card">
          <h2>Kemas kue ke toples</h2>
          <p>
            Mengurangi kue dalam gram serta satu wadah per toples. Tambahan
            seperti label/foil harus sudah termasuk biaya barang kemasan atau
            dicatat melalui alur terpisah; jangan dianggap gratis.
          </p>
          <form
            className="admin-stock-form"
            onSubmit={(e) => submit(e, "PACKING")}
          >
            <label>
              Varian
              <Dropdown
                label="Varian pengemasan"
                searchable
                required
                value={variant}
                onValueChange={setVariant}
                options={catalog.variants.map((v) => ({
                  value: v.id,
                  label: `${catalog.cookies.find((c) => c.id === v.cookieId)?.name} / ${catalog.jars.find((j) => j.id === v.jarId)?.name} / ${v.grams} g`,
                }))}
              />
            </label>
            <label>
              Barang wadah yang dipakai
              <Dropdown
                label="Barang wadah"
                searchable
                required
                value={packaging}
                onValueChange={setPackaging}
                options={packagingOptions}
              />
            </label>
            <label>
              Jumlah toples
              <input
                name="quantity"
                type="number"
                min={1}
                max={10000}
                required
              />
            </label>
            <label>
              Kode batch pengemasan
              <input name="batch" required maxLength={160} />
            </label>
            <label>
              Tanggal kemas
              <input name="occurredAt" type="date" required />
            </label>
            <button disabled={busy || !published}>Tinjau pengemasan</button>
          </form>
        </section>
      )}
      {section === "pesanan" && (
        <>
          <div className="admin-master-grid">
            <section className="admin-card">
              <h2>Catat permintaan pelanggan</h2>
              <p>
                WhatsApp tidak membuat pesanan otomatis. Catat kesepakatan
                pelanggan di sini; harga disimpan sebagai snapshot server.
              </p>
              <div className="admin-filters">
                <Dropdown
                  label="Jenis pilihan pesanan"
                  value={mode}
                  onValueChange={(v) => {
                    setMode(v as Selection["mode"]);
                    setContainer(
                      v === "jar"
                        ? catalog.jars[0].id
                        : (catalog.parcels[0]?.id ?? ""),
                    );
                    setCookies([]);
                  }}
                  options={[
                    { value: "jar", label: "Toples" },
                    { value: "parcel", label: "Parcel" },
                  ]}
                />
                <Dropdown
                  label="Kemasan pesanan"
                  searchable
                  value={container}
                  onValueChange={(v) => {
                    setContainer(v);
                    setCookies([]);
                  }}
                  options={(mode === "jar"
                    ? catalog.jars
                    : catalog.parcels
                  ).map((p) => ({ value: p.id, label: p.name }))}
                />
              </div>
              {jars.map((j, i) => (
                <label key={`${container}-${i}`}>
                  Kue slot {i + 1}
                  <Dropdown
                    label={`Kue pesanan ${i + 1}`}
                    searchable
                    value={cookies[i] ?? ""}
                    onValueChange={(v) =>
                      setCookies((old) => {
                        const next = [...old];
                        next[i] = v;
                        return next;
                      })
                    }
                    options={catalog.variants
                      .filter((v) => v.jarId === j)
                      .map((v) => ({
                        value: v.cookieId,
                        label: catalog.cookies.find((c) => c.id === v.cookieId)!
                          .name,
                      }))}
                  />
                </label>
              ))}
              <button
                disabled={!candidateValid || lines.length >= 20}
                onClick={() =>
                  setLines((old) => [
                    ...old,
                    { ...candidate, cookies: [...cookies] },
                  ])
                }
              >
                Tambahkan baris
              </button>
              {lines.map((s, i) => (
                <div key={i}>
                  <p>
                    {quote(catalog, s).name} ·{" "}
                    {rupiah(quote(catalog, s).subtotal)}
                  </p>
                  <label>
                    Jumlah baris {i + 1}
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={s.quantity}
                      onChange={(e) =>
                        setLines((old) =>
                          old.map((v, j) =>
                            j === i
                              ? {
                                  ...v,
                                  quantity: Math.max(
                                    1,
                                    Math.min(
                                      99,
                                      Math.trunc(Number(e.target.value)) || 1,
                                    ),
                                  ),
                                }
                              : v,
                          ),
                        )
                      }
                    />
                  </label>
                  <button
                    onClick={() =>
                      setLines((old) => old.filter((_, j) => j !== i))
                    }
                  >
                    Hapus baris
                  </button>
                </div>
              ))}
              <form onSubmit={(e) => submit(e, "ORDER")}>
                <label>
                  Nama pelanggan
                  <input name="customer" required maxLength={160} />
                </label>
                <label>
                  Referensi WhatsApp / pesanan
                  <input name="reference" required maxLength={160} />
                </label>
                <label>
                  Ongkir disepakati (Rp)
                  <input name="shipping" pattern="[0-9]+([.][0-9]{1,2})?" />
                  <small>
                    Boleh kosong untuk draft. Isi 0 bila ambil sendiri, bukan
                    untuk ongkir belum diketahui.
                  </small>
                </label>
                <label>
                  Catatan
                  <input name="note" maxLength={500} />
                </label>
                <button disabled={busy || !published || !lines.length}>
                  Tinjau draft pesanan
                </button>
              </form>
            </section>
            <section className="admin-card">
              <h2>Proses pesanan</h2>
              <form onSubmit={(e) => submit(e, "ORDER_STATUS")}>
                <label>
                  Pesanan
                  <Dropdown
                    label="Pesanan"
                    searchable
                    required
                    value={selectedOrder}
                    onValueChange={(v) => {
                      setSelectedOrder(v);
                      setParcelMappings({});
                    }}
                    options={orders.map((e) => ({
                      value: e.id,
                      label: `${String(e.data.reference)} / ${String(e.data.customer)} / ${currentStatus(e.id)}`,
                    }))}
                  />
                </label>
                <label>
                  Status berikutnya
                  <Dropdown
                    label="Status berikutnya"
                    value={status}
                    onValueChange={setStatus}
                    options={[
                      { value: "CONFIRMED", label: "Konfirmasi kesepakatan" },
                      {
                        value: "DISPATCHED",
                        label: "Serahkan / kirim (kurangi stok)",
                      },
                      {
                        value: "CANCELLED",
                        label: "Batalkan sebelum penyerahan",
                      },
                    ]}
                  />
                </label>
                {status === "DISPATCHED" &&
                  Array.from(
                    new Set(
                      orderSelections
                        .filter((s) => s.mode === "parcel")
                        .map((s) => s.container),
                    ),
                  ).map((id) => (
                    <label key={id}>
                      Kemasan luar{" "}
                      {catalog.parcels.find((p) => p.id === id)?.name ?? id}
                      <Dropdown
                        label={`Kemasan luar ${id}`}
                        required
                        searchable
                        value={parcelMappings[id] ?? ""}
                        onValueChange={(v) =>
                          setParcelMappings((old) => ({ ...old, [id]: v }))
                        }
                        options={packagingOptions}
                      />
                    </label>
                  ))}
                <small>
                  Konfirmasi belum mencadangkan stok. Penyerahan membutuhkan
                  stok toples cocok yang belum kedaluwarsa dan stok kemasan
                  parcel. Pesanan terkirim tidak dapat dibatalkan di alur ini.
                </small>
                <button disabled={busy || !selectedOrder}>
                  Tinjau perubahan status
                </button>
              </form>
            </section>
          </div>
          <section className="admin-card admin-history">
            <h2>Daftar pesanan</h2>
            <DataList<Event>
              label="pesanan"
              endpoint="/api/admin/operations/history?kind=ORDER"
              columns={[
                {
                  id: "reference",
                  label: "Referensi / Pelanggan",
                  value: (e) => String(e.data.reference),
                  cell: (e) => (
                    <>
                      <strong>{String(e.data.reference)}</strong>
                      <small>{String(e.data.customer)}</small>
                    </>
                  ),
                },
                {
                  id: "status",
                  label: "Status",
                  sortable: false,
                  value: (e) => currentStatus(e.id),
                  cell: (e) => (
                    <span className="admin-pill">{currentStatus(e.id)}</span>
                  ),
                },
                {
                  id: "subtotal",
                  label: "Subtotal produk",
                  numeric: true,
                  value: (e) => Number(e.data.subtotal),
                  cell: (e) => rupiah(Number(e.data.subtotal)),
                },
                {
                  id: "shipping",
                  label: "Ongkir",
                  numeric: true,
                  value: (e) => Number(e.data.shipping ?? -1),
                  cell: (e) =>
                    e.data.shipping === undefined
                      ? "Belum disepakati"
                      : rupiah(Number(e.data.shipping)),
                },
              ]}
              revision={events}
              onUnauthorized={onUnauthorized}
            >
              {(rows) =>
                rows.map((e) => (
                  <article key={e.id}>
                    <strong>
                      {String(e.data.reference)} · {String(e.data.customer)}
                    </strong>
                    <p>
                      {currentStatus(e.id)} · Subtotal{" "}
                      {rupiah(Number(e.data.subtotal))} · Ongkir{" "}
                      {e.data.shipping === undefined
                        ? "Belum disepakati"
                        : rupiah(Number(e.data.shipping))}
                    </p>
                  </article>
                ))
              }
            </DataList>
          </section>
        </>
      )}
      {section === "laporan" && (
        <section className="admin-card">
          <h2>Ringkasan penyerahan</h2>
          <p>
            Nilai penjualan produk dan biaya tercatat saat penyerahan. Bukan kas
            diterima atau laba akuntansi; ongkir, pajak, biaya pembayaran,
            retur, dan overhead yang belum dicatat tidak dianggap nol.
          </p>
          <DataList<Event>
            label="penyerahan"
            endpoint="/api/admin/operations/history?kind=DISPATCHED"
            columns={[
              {
                id: "orderId",
                label: "Referensi",
                sortable: false,
                value: (e) =>
                  String(
                    orders.find((o) => o.id === e.data.orderId)?.data
                      .reference ?? e.data.orderId,
                  ),
              },
              {
                id: "createdAt",
                label: "Penyerahan",
                value: (e) => e.createdAt,
                cell: (e) => e.createdAt.slice(0, 10),
              },
              {
                id: "revenue",
                label: "Penjualan produk",
                numeric: true,
                sortable: false,
                value: (e) =>
                  Number(
                    orders.find((o) => o.id === e.data.orderId)?.data
                      .subtotal ?? 0,
                  ),
                cell: (e) =>
                  rupiah(
                    Number(
                      orders.find((o) => o.id === e.data.orderId)?.data
                        .subtotal ?? 0,
                    ),
                  ),
              },
              {
                id: "cost",
                label: "Biaya tercatat",
                numeric: true,
                value: (e) => Number(e.data.cost),
                cell: (e) => rupiah(Number(e.data.cost)),
              },
              {
                id: "difference",
                label: "Selisih",
                numeric: true,
                sortable: false,
                value: (e) =>
                  Number(
                    orders.find((o) => o.id === e.data.orderId)?.data
                      .subtotal ?? 0,
                  ) - Number(e.data.cost),
                cell: (e) =>
                  rupiah(
                    Number(
                      orders.find((o) => o.id === e.data.orderId)?.data
                        .subtotal ?? 0,
                    ) - Number(e.data.cost),
                  ),
              },
            ]}
            revision={events}
            onUnauthorized={onUnauthorized}
          >
            {(rows) =>
              rows.map((e) => {
                const o = orders.find((o) => o.id === e.data.orderId);
                return (
                  <article key={e.id}>
                    <strong>{String(o?.data.reference)}</strong>
                    <p>
                      Penjualan produk {rupiah(Number(o?.data.subtotal))} ·
                      Biaya tercatat {rupiah(Number(e.data.cost))} · Selisih{" "}
                      {rupiah(Number(o?.data.subtotal) - Number(e.data.cost))}
                    </p>
                  </article>
                );
              })
            }
          </DataList>
        </section>
      )}
      {["produksi", "pengemasan"].includes(section) && (
        <section className="admin-card admin-history">
          <h2>Batch tercatat</h2>
          <DataList<Event>
            label="batch"
            endpoint={`/api/admin/operations/history?kind=${section === "produksi" ? "PRODUCTION" : "PACKING"}`}
            columns={[
              {
                id: "batch",
                label: "Batch",
                value: (e) => String(e.data.batch),
              },
              {
                id: "occurredAt",
                label: "Tanggal",
                value: (e) => String(e.data.occurredAt),
              },
              {
                id: section === "produksi" ? "yieldGrams" : "quantity",
                label: "Hasil",
                numeric: true,
                value: (e) => Number(e.data.yieldGrams ?? e.data.quantity),
                cell: (e) =>
                  `${e.data.yieldGrams ?? e.data.quantity} ${section === "produksi" ? "g" : "toples"}`,
              },
              {
                id: "cost",
                label: "Biaya",
                numeric: true,
                value: (e) => Number(e.data.cost),
                cell: (e) => rupiah(Number(e.data.cost)),
              },
              {
                id: "expiresAt",
                label: "Kedaluwarsa",
                value: (e) => String(e.data.expiresAt),
              },
            ]}
            revision={events}
            onUnauthorized={onUnauthorized}
          >
            {(rows) =>
              rows.map((e) => (
                <article key={e.id}>
                  <strong>{String(e.data.batch)}</strong>
                  <p>
                    {String(e.data.yieldGrams ?? e.data.quantity)}{" "}
                    {e.kind === "PRODUCTION" ? "g" : "toples"} · Biaya{" "}
                    {rupiah(Number(e.data.cost))} · Kedaluwarsa{" "}
                    {String(e.data.expiresAt)}
                  </p>
                </article>
              ))
            }
          </DataList>
        </section>
      )}
      <Dialog.Root
        open={Boolean(review)}
        onOpenChange={(open) => {
          if (!open && !busy) setReview(null);
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="admin-review-overlay" />
          <Dialog.Content
            className="admin-review"
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              reviewTrigger.current?.focus();
            }}
          >
            <Dialog.Title>Tinjau pencatatan</Dialog.Title>
            <Dialog.Description>
              Periksa ID, jumlah, tanggal, serta biaya. Transaksi tersimpan
              tidak dapat dihapus. Jika timeout, periksa daftar sebelum
              mengulang dengan permintaan baru.
            </Dialog.Description>
            <pre
              style={{
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                fontSize: 12,
              }}
            >
              {review ? JSON.stringify(review.data, null, 2) : ""}
            </pre>
            <p role="status">{message}</p>
            <div className="admin-review-actions">
              <Dialog.Close disabled={busy}>Kembali edit</Dialog.Close>
              <button disabled={busy} onClick={save}>
                {busy ? "Menyimpan…" : "Simpan pencatatan"}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
