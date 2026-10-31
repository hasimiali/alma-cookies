"use client";

import { useState } from "react";
import { JarVisual } from "./configurator";
import {
  cookieOptions,
  jarOptions,
  parcelOptions,
  type CookieId,
  type JarId,
} from "@/lib/configurator";

export function PhotoGuideMockup() {
  const [jar, setJar] = useState<JarId>("round");
  const [cookie, setCookie] = useState<CookieId>("butter");
  const [active, setActive] = useState(0);
  const [contents, setContents] = useState<CookieId[]>([
    "butter",
    "cocoa",
    "flower",
  ]);
  const parcel = parcelOptions[1];
  return (
    <div className="guide-mockups">
      <article className="guide-mockup">
        <h3>Mockup toples di website</h3>
        <p>
          Ilustrasi kebutuhan pemotretan. Ubah bentuk dan isi untuk melihat
          kombinasi yang harus didukung aset.
        </p>
        <div className="guide-jar-stage">
          <JarVisual jar={jar} cookie={cookie} />
        </div>
        <fieldset>
          <legend>Bentuk toples contoh</legend>
          {jarOptions.map((item) => (
            <button
              key={item.id}
              aria-pressed={jar === item.id}
              onClick={() => setJar(item.id)}
            >
              {item.name}
            </button>
          ))}
        </fieldset>
        <fieldset>
          <legend>Isi toples contoh</legend>
          {cookieOptions.map((item) => (
            <button
              key={item.id}
              aria-pressed={cookie === item.id}
              onClick={() => setCookie(item.id)}
            >
              {item.name}
            </button>
          ))}
        </fieldset>
        <p className="guide-callout">
          Aset yang dibutuhkan: siluet toples → area isi → kaca depan, tutup,
          dan label. Jika memotret tiap kombinasi, ketiga bagian ini menyatu
          dalam satu foto.
        </p>
      </article>
      <article className="guide-mockup">
        <h3>Mockup slot parcel di website</h3>
        <p>
          Contoh Trio: A + A + B. Susunan ditentukan admin; pelanggan hanya
          mengganti kue per toples. Bukan paket Alma yang sudah dikonfirmasi.
        </p>
        <div className="guide-parcel-stage">
          {parcel.jars.map((type, i) => (
            <button
              key={i}
              aria-label={`Edit slot ${i + 1}`}
              aria-pressed={active === i}
              onClick={() => setActive(i)}
            >
              <JarVisual jar={type} cookie={contents[i]} />
              <span>
                Slot {i + 1} · {type === "round" ? "A" : "B"}
              </span>
            </button>
          ))}
        </div>
        <fieldset>
          <legend>Isi slot {active + 1}</legend>
          {cookieOptions.map((item) => (
            <button
              key={item.id}
              aria-pressed={contents[active] === item.id}
              onClick={() =>
                setContents((current) =>
                  current.map((value, i) => (i === active ? item.id : value)),
                )
              }
            >
              {item.name}
            </button>
          ))}
        </fieldset>
        <p className="guide-callout">
          Foto dasar kemasan kosong + posisi tetap setiap slot + layer bibir
          box/pita di depan. Jangan menutupi area isi yang perlu berubah.
        </p>
      </article>
    </div>
  );
}
