"use client";

import { useState, useSyncExternalStore } from "react";
import { motion } from "motion/react";
import {
  cookieOptions,
  jarOptions,
  parcelOptions,
  recipeEvent,
  recipeJars,
  recipeName,
  recipeStorageKey,
  readRecipes,
  type CookieId,
  type JarId,
  type Recipe,
  type SavedRecipe,
} from "@/lib/configurator";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(recipeEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(recipeEvent, callback);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(recipeStorageKey) ?? "[]";
  } catch {
    return "[]";
  }
}
const serverSnapshot = () => "[]";

export function JarVisual({
  jar,
  cookie,
  jarName,
  cookieName,
}: {
  jar: JarId;
  cookie?: CookieId;
  jarName?: string;
  cookieName?: string;
}) {
  const item = cookieOptions.find((entry) => entry.id === cookie);
  return (
    <svg
      className={`custom-jar custom-jar-${jar}`}
      viewBox="0 0 180 250"
      role="img"
      aria-label={`Simulasi ${jarName ?? jarOptions.find((entry) => entry.id === jar)?.name}, ${cookieName ?? item?.name ?? "belum diisi"}`}
    >
      <ellipse cx="90" cy="231" rx="67" ry="10" fill="#261d1714" />
      <path
        d={
          jar === "tall"
            ? "M43 40 Q30 45 30 65 V213 Q30 228 45 228 H135 Q150 228 150 213 V65 Q150 45 137 40Z"
            : "M40 68 Q16 80 16 108 V204 Q16 228 40 228 H140 Q164 228 164 204 V108 Q164 80 140 68Z"
        }
        fill="#faf6ed"
        stroke="#8c7b68"
        strokeWidth="2"
      />
      {item && (
        <g
          key={cookieName ?? cookie}
          fill={item.color}
          stroke="#261d1750"
          strokeWidth="1.5"
        >
          {Array.from({ length: jar === "tall" ? 12 : 9 }, (_, i) => {
            const x =
              (jar === "tall" ? 53 : 46) + (i % 3) * (jar === "tall" ? 37 : 44);
            const y = 201 - Math.floor(i / 3) * 35;
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${i * 23})`}>
                {item.detail === "flower" ? (
                  <path d="M0 -17 C8 -24 13 -15 12 -9 C25 -8 24 5 14 8 C16 20 4 24 0 15 C-8 25 -19 16 -13 7 C-26 3 -22 -10 -12 -9 C-15 -21 -3 -24 0 -17Z" />
                ) : (
                  <circle r="18" />
                )}
                {item.detail === "chips" ? (
                  <g fill="#291b15">
                    <circle cx="-7" cy="-5" r="3" />
                    <circle cx="6" cy="-8" r="2.5" />
                    <circle cx="3" cy="7" r="3" />
                  </g>
                ) : (
                  <path d="M-8 -5L7 -5M-9 1L9 1M-6 7L6 7" stroke="#fff5dc55" />
                )}
              </g>
            );
          })}
        </g>
      )}
      <path
        d={
          jar === "tall"
            ? "M38 59V211Q38 220 47 220"
            : "M25 107V201Q25 217 42 217"
        }
        fill="none"
        stroke="white"
        strokeWidth="5"
        opacity=".7"
      />
      <rect
        x={jar === "tall" ? 28 : 32}
        y={jar === "tall" ? 27 : 55}
        width={jar === "tall" ? 124 : 116}
        height="22"
        rx="4"
        fill="#483a2d"
      />
      <path d={jar === "tall" ? "M33 34H147" : "M37 62H143"} stroke="#b8a78c" />
      <rect
        x="52"
        y="123"
        width="76"
        height="41"
        fill="#f5f0e7ed"
        stroke="#8c7b6860"
      />
      <text
        x="90"
        y="142"
        textAnchor="middle"
        fill="#261d17"
        fontSize="9"
        letterSpacing="2"
      >
        SIMULASI
      </text>
      <text x="90" y="154" textAnchor="middle" fill="#6c5b4d" fontSize="7">
        {item ? (cookieName ? "PILIHANMU" : item.name) : "PILIH ISI"}
      </text>
    </svg>
  );
}

export function Configurator() {
  const [mode, setMode] = useState<Recipe["mode"]>("jar");
  const [jar, setJar] = useState<JarId>("round");
  const [parcel, setParcel] = useState("duo");
  const [choices, setChoices] = useState<
    Record<string, (CookieId | undefined)[]>
  >({});
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState("");
  const raw = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const saved = readRecipes(raw);
  const container = mode === "jar" ? jar : parcel;
  const key = `${mode}:${container}`;
  const jars = recipeJars({ mode, container });
  const cookies = choices[key] ?? [];
  const complete = jars.every((_, i) => cookies[i]);
  const filled = jars.filter((_, i) => cookies[i]).length;
  function changeContainer(id: string) {
    if (mode === "jar") setJar(id as JarId);
    else setParcel(id);
    setActive(0);
    setMessage("");
  }
  function persist(next: SavedRecipe[], success: string) {
    try {
      localStorage.setItem(recipeStorageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(recipeEvent));
      setMessage(success);
    } catch {
      setMessage(
        "Penyimpanan tidak tersedia. Izinkan penyimpanan browser lalu coba lagi.",
      );
    }
  }
  function save() {
    if (!complete) return;
    const recipe: Recipe = {
      mode,
      container,
      cookies: jars.map((_, i) => cookies[i]!),
    };
    const duplicate = saved.find(
      (item) =>
        item.mode === mode &&
        item.container === container &&
        item.cookies.every((cookie, i) => cookie === recipe.cookies[i]),
    );
    if (duplicate) {
      setMessage("Racikan ini sudah tersimpan.");
      return;
    }
    if (saved.length >= 10) {
      setMessage(
        "Maksimal 10 racikan. Hapus salah satu sebelum menyimpan yang baru.",
      );
      return;
    }
    persist(
      [...saved, { ...recipe, id: crypto.randomUUID() }],
      "Racikan tersimpan di perangkat ini. Bukan pesanan.",
    );
  }
  function restore(recipe: SavedRecipe) {
    setMode(recipe.mode);
    if (recipe.mode === "jar") setJar(recipe.container as JarId);
    else setParcel(recipe.container);
    setChoices((current) => ({
      ...current,
      [`${recipe.mode}:${recipe.container}`]: [...recipe.cookies],
    }));
    setActive(0);
    setMessage("Racikan dibuka. Ubah isinya lalu simpan sebagai racikan baru.");
  }

  return (
    <section
      className="custom-section section-light"
      id="racik"
      aria-labelledby="custom-title"
    >
      <div className="custom-heading">
        <span className="eyebrow">BUAT PILIHANMU SENDIRI</span>
        <h2 id="custom-title">
          Satu toples.
          <br />
          <em>Caramu sendiri.</em>
        </h2>
        <p>
          Pilih toples, tentukan isi. Atau susun pilihan kue dalam sebuah
          bingkisan.
        </p>
      </div>
      <p className="custom-notice">
        Katalog contoh untuk mencoba racikan. Bentuk toples, kue, dan susunan
        parcel di sini adalah simulasi, belum katalog Alma. Harga dan ukuran
        belum tersedia.
      </p>
      <div className="custom-layout">
        <div className="custom-stage">
          <div className="custom-stage-top">
            <span className="eyebrow">
              {mode === "jar" ? "TOPLES PILIHANMU" : "ISI BINGKISANMU"}
            </span>
            <span>
              {filled} / {jars.length} terisi
            </span>
          </div>
          <div
            className={`custom-composition ${mode === "parcel" ? "custom-parcel" : "custom-single"}`}
          >
            {jars.map((type, i) => (
              <button
                key={`${key}:${i}`}
                className="custom-slot"
                aria-label={`Pilih toples ${i + 1}: ${jarOptions.find((entry) => entry.id === type)?.name}`}
                aria-pressed={active === i}
                onClick={() => setActive(i)}
              >
                <motion.div
                  initial={false}
                  animate={{ y: active === i ? -8 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <JarVisual jar={type} cookie={cookies[i]} />
                </motion.div>
                <span>Toples {i + 1}</span>
                <small>
                  {cookies[i]
                    ? cookieOptions.find((entry) => entry.id === cookies[i])
                        ?.name
                    : "Pilih kue"}
                </small>
              </button>
            ))}
          </div>
          <p className="custom-stage-caption">
            {mode === "parcel"
              ? "Pilih toples pada gambar untuk mengatur isinya. Jumlah dan jenis toples mengikuti paket."
              : "Bentuk toples dan isi mengikuti pilihanmu."}
          </p>
        </div>
        <div className="custom-controls">
          <div className="custom-modes" role="group" aria-label="Jenis racikan">
            {(
              [
                ["jar", "Racik toples"],
                ["parcel", "Racik parcel"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                aria-pressed={mode === value}
                onClick={() => {
                  setMode(value);
                  setActive(0);
                  setMessage("");
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <fieldset>
            <legend>
              01 /{" "}
              {mode === "jar" ? "Pilih bentuk toples" : "Pilih paket parcel"}
            </legend>
            <div className="custom-options">
              {(mode === "jar" ? jarOptions : parcelOptions).map((option) => (
                <button
                  key={option.id}
                  aria-pressed={container === option.id}
                  onClick={() => changeContainer(option.id)}
                >
                  {option.name}
                  {"jars" in option && (
                    <small>
                      {option.jars
                        .map((type) => (type === "round" ? "A" : "B"))
                        .join(" + ")}{" "}
                      · {option.jars.length} toples tetap
                    </small>
                  )}
                </button>
              ))}
            </div>
          </fieldset>
          {mode === "parcel" && (
            <div
              className="custom-slot-picker"
              role="group"
              aria-label="Toples yang akan diisi"
            >
              {jars.map((_, i) => (
                <button
                  key={i}
                  aria-pressed={active === i}
                  onClick={() => setActive(i)}
                >
                  Toples {i + 1}
                  {cookies[i] ? " · Terisi" : " · Kosong"}
                </button>
              ))}
            </div>
          )}
          <fieldset>
            <legend>02 / Pilih kue untuk toples {active + 1}</legend>
            <p className="custom-help">
              Satu jenis kue per toples. Klik pilihan lain untuk mengganti isi.
            </p>
            <div className="custom-cookie-options">
              {cookieOptions.map((cookie) => (
                <button
                  key={cookie.id}
                  aria-pressed={cookies[active] === cookie.id}
                  onClick={() => {
                    setChoices((current) => {
                      const next = [...(current[key] ?? [])];
                      next[active] = cookie.id;
                      return { ...current, [key]: next };
                    });
                    setMessage("");
                  }}
                >
                  <span
                    className={`custom-cookie-swatch swatch-${cookie.detail}`}
                    style={{ backgroundColor: cookie.color }}
                    aria-hidden="true"
                  />
                  <span>
                    {cookie.name}
                    <small>{cookie.description}</small>
                  </span>
                  <span aria-hidden="true">
                    {cookies[active] === cookie.id ? "✓" : "+"}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="custom-summary">
            <h3>Racikanmu</h3>
            <ul>
              {jars.map((type, i) => (
                <li key={i}>
                  <span>
                    Toples {i + 1} ·{" "}
                    {jarOptions.find((entry) => entry.id === type)?.name}
                  </span>
                  <strong>
                    {cookieOptions.find((entry) => entry.id === cookies[i])
                      ?.name ?? "Belum dipilih"}
                  </strong>
                </li>
              ))}
            </ul>
            <button
              className="button button-dark"
              disabled={!complete}
              onClick={save}
            >
              Simpan racikan <span aria-hidden="true">↗</span>
            </button>
            <p className="custom-help">
              {complete
                ? "Disimpan hanya di browser ini, bukan pesanan atau reservasi."
                : `Pilih isi untuk ${jars.length - filled} toples lagi untuk menyimpan.`}
            </p>
          </div>
          <p className="custom-status" role="status">
            {message}
          </p>
        </div>
      </div>
      <div className="custom-saved">
        <h3>
          Racikan tersimpan <span>({saved.length}/10)</span>
        </h3>
        <p className="custom-help">
          Tidak tersinkron antarperangkat. Data dapat hilang jika penyimpanan
          browser dihapus.
        </p>
        {saved.length === 0 ? (
          <p>Belum ada racikan tersimpan.</p>
        ) : (
          <ul>
            {saved.map((recipe) => (
              <li key={recipe.id}>
                <div>
                  <strong>{recipeName(recipe)}</strong>
                  <p>
                    {recipe.cookies
                      .map(
                        (id, i) =>
                          `Toples ${i + 1}: ${cookieOptions.find((cookie) => cookie.id === id)?.name}`,
                      )
                      .join(" · ")}
                  </p>
                </div>
                <button
                  onClick={() => restore(recipe)}
                  aria-label={`Buka racikan ${recipeName(recipe)}`}
                >
                  Buka
                </button>
                <button
                  onClick={() =>
                    persist(
                      saved.filter((entry) => entry.id !== recipe.id),
                      "Racikan dihapus dari perangkat ini.",
                    )
                  }
                  aria-label={`Hapus racikan ${recipeName(recipe)}`}
                >
                  Hapus
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
