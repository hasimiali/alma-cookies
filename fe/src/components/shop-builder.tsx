"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Dropdown } from "./ui/dropdown";
import { JarVisual } from "./configurator";
import {
  initialCatalog,
  quote,
  rupiah,
  whatsappMessage,
  whatsappUrl,
  type Catalog,
  type Selection,
} from "@/lib/catalog";
import "../app/shop.css";

const storageKey = "alma-shop-selections-v1";
export function ShopBuilder() {
  const [catalog, setCatalog] = useState<Catalog>(initialCatalog);
  const [mode, setMode] = useState<Selection["mode"]>("jar");
  const [container, setContainer] = useState("hexa");
  const [cookies, setCookies] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [saved, setSaved] = useState<Selection[]>([]);
  const [customer, setCustomer] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/catalog", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (
          active &&
          data?.variants?.length &&
          data?.jars?.length &&
          Array.isArray(data?.parcels)
        )
          setCatalog(data);
      })
      .catch(() => {});
    void Promise.resolve().then(() => {
      if (!active) return;
      try {
        const data: unknown = JSON.parse(
          localStorage.getItem(storageKey) ?? "[]",
        );
        if (Array.isArray(data))
          setSaved(
            data.slice(0, 20).filter((v): v is Selection => {
              return Boolean(
                v &&
                ["jar", "parcel"].includes(v.mode) &&
                typeof v.container === "string" &&
                Array.isArray(v.cookies) &&
                v.cookies.every((id: unknown) => typeof id === "string") &&
                Number.isInteger(v.quantity) &&
                v.quantity >= 1 &&
                v.quantity <= 99,
              );
            }),
          );
      } catch {}
    });
    return () => {
      active = false;
    };
  }, []);
  const parcel = catalog.parcels.find((p) => p.id === container);
  const jars = mode === "jar" ? [container] : (parcel?.jars ?? []);
  const current: Selection = { mode, container, cookies, quantity };
  let price: ReturnType<typeof quote> | undefined;
  try {
    price = quote(catalog, current);
  } catch {}
  const validSaved = saved.every((s) => {
    try {
      quote(catalog, s);
      return true;
    } catch {
      return false;
    }
  });
  function changeMode(next: Selection["mode"]) {
    setMode(next);
    setContainer(
      next === "jar" ? catalog.jars[0].id : (catalog.parcels[0]?.id ?? ""),
    );
    setCookies([]);
    setMessage("");
  }
  function persist(next: Selection[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(next);
      setMessage("Pilihan tersimpan di perangkat ini. Belum menjadi pesanan.");
    } catch {
      setMessage("Penyimpanan tidak tersedia. Pilihan belum tersimpan.");
    }
  }
  let wa = "";
  if (saved.length && validSaved)
    try {
      wa = whatsappUrl(whatsappMessage(catalog, saved, customer, note));
    } catch {}
  return (
    <section
      id="racik"
      className="section-light shop-section"
      aria-labelledby="shop-title"
    >
      <div className="shop-heading">
        <span className="eyebrow">PILIHAN ALMA / 2026</span>
        <h2 id="shop-title">
          Toples untuk dinikmati.
          <br />
          <em>Parcel untuk dibagikan.</em>
        </h2>
        <p>
          Pilih kemasan, isi dengan kue kesukaanmu, lalu tanyakan rinciannya
          kepada Alma.
        </p>
      </div>
      <div className="shop-layout">
        <div className="shop-builder">
          <div
            className="custom-modes"
            role="group"
            aria-label="Jenis pembelian"
          >
            <button
              aria-pressed={mode === "jar"}
              onClick={() => changeMode("jar")}
            >
              Toples satuan
            </button>
            <button
              aria-pressed={mode === "parcel"}
              onClick={() => changeMode("parcel")}
            >
              Racik parcel
            </button>
          </div>
          <label>
            {mode === "jar" ? "Pilih toples" : "Pilih paket parcel"}
            <Dropdown
              label={mode === "jar" ? "Toples" : "Paket parcel"}
              searchable
              value={container}
              onValueChange={(v) => {
                setContainer(v);
                setCookies([]);
              }}
              options={(mode === "jar" ? catalog.jars : catalog.parcels).map(
                (p) => ({ value: p.id, label: p.name }),
              )}
            />
          </label>
          <p className="shop-note">
            {mode === "parcel"
              ? `${jars.length} toples dengan struktur tetap. Setiap toples dapat diisi kue berbeda. Biaya kemasan luar ${rupiah(parcel?.packagingPrice ?? 0)} per paket.`
              : "Netto dan harga mengikuti jenis kue, bukan kapasitas wadah."}
          </p>
          <div className="shop-slots">
            <div
              className={`shop-preview ${mode === "parcel" ? "shop-preview-parcel" : ""}`}
            >
              <div className="shop-preview-heading">
                <span className="eyebrow">
                  {mode === "parcel" ? "PARCEL PILIHANMU" : "TOPLES PILIHANMU"}
                </span>
                <span>
                  {cookies.filter(Boolean).length} / {jars.length} terisi
                </span>
              </div>
              <div className="shop-preview-jars">
                {jars.map((jarId, i) => {
                  const jar = catalog.jars.find((entry) => entry.id === jarId);
                  const cookie = catalog.cookies.find(
                    (entry) => entry.id === cookies[i],
                  );
                  return (
                    <figure key={`${container}-${i}`}>
                      <JarVisual
                        jar={
                          jarId === "langsing" || jarId === "tabung"
                            ? "tall"
                            : "round"
                        }
                        cookie={cookie ? "butter" : undefined}
                        jarName={jar?.name ?? jarId}
                        cookieName={cookie?.name}
                      />
                      <figcaption>
                        <span>TOPLES {String(i + 1).padStart(2, "0")}</span>
                        <strong>{cookie?.name ?? "Pilih isi toplesmu"}</strong>
                        <small>{jar?.name}</small>
                      </figcaption>
                    </figure>
                  );
                })}
              </div>
              <p className="shop-note">
                Ilustrasi simulasi, bukan foto produk. Bentuk wadah, tampilan
                kue, dan jumlah dalam ilustrasi tidak mewakili produk
                sebenarnya.
              </p>
            </div>
            {jars.map((jarId, i) => {
              const jar = catalog.jars.find((j) => j.id === jarId);
              const variants = catalog.variants.filter(
                (v) => v.jarId === jarId,
              );
              const selected = variants.find((v) => v.cookieId === cookies[i]);
              return (
                <motion.div
                  key={`${mode}-${container}-${i}`}
                  initial={false}
                  animate={{ opacity: 1 }}
                  className="shop-slot"
                >
                  <span className="shop-slot-number">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <strong>
                      Toples {i + 1} · {jar?.name}
                    </strong>
                    <small>{jar?.code}</small>
                    <Dropdown
                      label={`Kue toples ${i + 1}`}
                      searchable
                      value={cookies[i] ?? ""}
                      onValueChange={(v) =>
                        setCookies((old) => {
                          const next = [...old];
                          next[i] = v;
                          return next;
                        })
                      }
                      placeholder="Pilih kue"
                      options={variants.map((v) => ({
                        value: v.cookieId,
                        label: `${catalog.cookies.find((c) => c.id === v.cookieId)?.name} · ${v.grams} g · ${rupiah(v.price)}`,
                      }))}
                    />
                    {selected && (
                      <p>
                        {selected.grams} g netto · {rupiah(selected.price)}
                      </p>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
          <label>
            Jumlah {mode === "parcel" ? "paket" : "toples"}
            <input
              type="number"
              min={1}
              max={99}
              step={1}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            />
          </label>
          <div className="shop-price">
            <span>Subtotal produk</span>
            <strong>
              {price ? rupiah(price.subtotal) : "Lengkapi pilihan"}
            </strong>
          </div>
          <p className="shop-note">
            Ongkir dan ketersediaan dikonfirmasi admin. Pilihan yang datanya
            belum lengkap tidak ditawarkan.
          </p>
          <button
            className="button button-dark"
            disabled={!price || saved.length >= 20}
            onClick={() =>
              persist([...saved, { ...current, cookies: [...cookies] }])
            }
          >
            Tambahkan ke rincian <span aria-hidden="true">+</span>
          </button>
          <p role="status">{message}</p>
        </div>
        <aside className="shop-summary" aria-label="Rincian WhatsApp">
          <span className="eyebrow">RINCIAN PILIHANMU</span>
          <h3>
            Dari pilihan,
            <br />
            menjadi percakapan.
          </h3>
          {!saved.length ? (
            <p>
              Belum ada pilihan. Tambahkan toples atau parcel untuk menyusun
              rincian.
            </p>
          ) : (
            <ol>
              {saved.map((s, i) => {
                let q;
                try {
                  q = quote(catalog, s);
                } catch {}
                return (
                  <li key={i}>
                    <strong>
                      {q?.name ?? "Pilihan perlu ditinjau"} × {s.quantity}
                    </strong>
                    {q?.slots.map((v, j) => (
                      <small key={j}>
                        {v.cookie} · {v.jar} · {v.grams} g · {rupiah(v.price)}
                      </small>
                    ))}
                    {q && (
                      <>
                        <small>
                          Kemasan parcel/paket: {rupiah(q.packaging)}
                        </small>
                        <p>{rupiah(q.subtotal)}</p>
                      </>
                    )}
                    <button
                      className="text-link"
                      onClick={() => persist(saved.filter((_, j) => j !== i))}
                    >
                      Hapus pilihan {i + 1}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          {!validSaved && (
            <p role="alert">
              Katalog berubah. Hapus pilihan yang tidak tersedia dan pilih ulang
              sebelum mengirim.
            </p>
          )}
          <label>
            Nama (opsional)
            <input
              maxLength={100}
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
            />
          </label>
          <label>
            Catatan (opsional)
            <textarea
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
          {saved.length > 0 && validSaved && (
            <div className="shop-price">
              <span>Subtotal produk</span>
              <strong>
                {rupiah(
                  saved.reduce((sum, s) => sum + quote(catalog, s).subtotal, 0),
                )}
              </strong>
            </div>
          )}
          {wa ? (
            <a
              className="button button-dark"
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
            >
              Kirim rincian ke WhatsApp ↗
            </a>
          ) : (
            <button className="button button-dark" disabled>
              Kirim rincian ke WhatsApp
            </button>
          )}
          <p className="shop-note">
            Membuka WhatsApp tidak mengirim otomatis, tidak menyimpan pesanan di
            sistem, dan tidak memesan stok. Harga akhir, ongkir, ketersediaan,
            serta pembayaran dikonfirmasi Alma.
          </p>
        </aside>
      </div>
    </section>
  );
}
