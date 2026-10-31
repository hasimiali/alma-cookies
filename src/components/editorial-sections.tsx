"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { collections } from "@/lib/collections";
import { ProductArt } from "./product-art";
import { ReferencePhoto } from "./reference-photo";

export function BrandStrip() {
  return (
    <div className="brand-strip" aria-label="Little moments. Lasting memories.">
      <span>LITTLE MOMENTS.</span>
      <span aria-hidden="true">✳</span>
      <span>LASTING MEMORIES.</span>
      <span aria-hidden="true">✳</span>
      <a href="#ritual">THE ALMA WAY ↗</a>
    </div>
  );
}

export function FeaturedCollection() {
  const [index, setIndex] = useState(0);
  const item = collections[index];
  return (
    <section className="featured-section" aria-labelledby="featured-title">
      <div className="featured-heading">
        <span className="eyebrow">02 / IN THE SPOTLIGHT</span>
        <h2 id="featured-title">
          Small jar.
          <br />
          <em>Big feeling.</em>
        </h2>
        <p>
          Sebuah pilihan kecil.
          <br />
          Untuk momen yang terasa besar.
        </p>
        <div className="feature-picker" aria-label="Pilih konsep unggulan">
          {collections.map((entry, i) => (
            <button
              key={entry.slug}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              <span>0{i + 1}</span>
              {entry.name}
              <span aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
      </div>
      <div className="featured-stage">
        <div className="stage-orbit" aria-hidden="true" />
        <motion.div
          key={item.slug}
          className="featured-object"
          initial={false}
          animate={{ rotate: [2, 0], scale: [0.97, 1] }}
          transition={{ duration: 0.5 }}
        >
          <ProductArt tone={item.tone} />
        </motion.div>
        <span className="stage-word" aria-hidden="true">
          SHARE.
        </span>
        <div className="featured-caption" aria-live="polite">
          <div>
            <span className="eyebrow">CONCEPT Nº {item.number}</span>
            <h3>{item.name}</h3>
          </div>
          <Link
            href={`/koleksi/${item.slug}`}
            className="round-link"
            aria-label={`Jelajahi ${item.name}`}
          >
            ↗
          </Link>
        </div>
        <span className="stage-disclaimer">
          FOTO REFERENSI · DETAIL & HARGA MENYUSUL
        </span>
      </div>
    </section>
  );
}

const details = [
  {
    title: "A closer look.",
    label: "01 / TOPLES",
    copy: "Satu tempat untuk hal-hal kecil yang ingin dibagikan.",
    mode: "jar",
  },
  {
    title: "Little details.",
    label: "02 / DETAIL",
    copy: "Mendekat sejenak. Menikmati detail yang sering terlewat.",
    mode: "detail",
  },
  {
    title: "Made for a moment.",
    label: "03 / SAJIAN",
    copy: "Buka percakapan. Sisakan waktu untuk duduk bersama.",
    mode: "serve",
  },
];

export function InsideJar() {
  const [index, setIndex] = useState(0);
  const detail = details[index];
  return (
    <section
      className="inside-section section-light"
      aria-labelledby="inside-title"
    >
      <div className={`inside-visual inside-${detail.mode}`}>
        <div className="inside-grid" aria-hidden="true" />
        <ProductArt />
        <span className="crosshair crosshair-one" aria-hidden="true">
          +
        </span>
        <span className="crosshair crosshair-two" aria-hidden="true">
          +
        </span>
        <span className="inside-coordinate">
          ALMA STUDY / {String(index + 1).padStart(2, "0")}
        </span>
        <span className="image-disclaimer">
          FOTO REFERENSI — BUKAN PRODUK ALMA
        </span>
      </div>
      <div className="inside-copy">
        <span className="eyebrow">03 / INSIDE THE JAR</span>
        <h2 id="inside-title">
          Hal kecil.
          <br />
          <em>Lihat lebih dekat.</em>
        </h2>
        <div className="detail-switcher" aria-label="Pilih sudut pandang">
          {details.map((entry, i) => (
            <button
              key={entry.mode}
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <div className="inside-description" aria-live="polite">
          <h3>{detail.title}</h3>
          <p>{detail.copy}</p>
        </div>
        <p className="fine-print">
          Eksplorasi foto referensi. Foto, tekstur, bahan, dan informasi produk
          asli akan ditambahkan setelah tersedia.
        </p>
      </div>
    </section>
  );
}

export function Ritual() {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const x = useTransform(scrollYProgress, [0, 1], [50, -50]);
  return (
    <section className="ritual-section" id="ritual" ref={ref}>
      <div className="ritual-top">
        <span className="eyebrow">04 / THE ALMA RITUAL</span>
        <span className="eyebrow">TAKE A LITTLE TIME.</span>
      </div>
      <div className="ritual-title">
        <motion.h2 style={{ x: reduceMotion ? 0 : x }}>
          OPEN. SHARE.
          <br />
          <em>Stay a little longer.</em>
        </motion.h2>
      </div>
      <div className="ritual-steps">
        {[
          ["01", "Buka.", "Mulai dari satu toples.", "open"],
          ["02", "Sajikan.", "Beri ruang untuk jeda.", "plate"],
          ["03", "Bagikan.", "Sisakan waktu untuk cerita.", "share"],
        ].map(([number, title, copy, scene]) => (
          <article key={number}>
            <div className={`ritual-scene scene-${scene}`}>
              <ReferencePhoto
                photo={
                  number === "01"
                    ? "classic"
                    : number === "02"
                      ? "ritual"
                      : "moment"
                }
              />
              <div className="ritual-plate" />
              <div className="ritual-cookie" />
              <div className="ritual-cookie second" />
              <div className="ritual-cookie third" />
              <span className="scene-line" />
            </div>
            <div className="ritual-step-title">
              <span>{number}</span>
              <h3>{title}</h3>
              <span aria-hidden="true">↗</span>
            </div>
            <p>{copy}</p>
          </article>
        ))}
      </div>
      <p className="ritual-note">
        Konsep momen penyajian — bukan penjelasan proses produksi Alma.
      </p>
    </section>
  );
}

export function SharingMoment() {
  return (
    <section className="sharing-moment" aria-labelledby="moment-title">
      <span className="eyebrow">06 / MAKE ROOM FOR A LITTLE JOY</span>
      <div className="moment-composition">
        <ReferencePhoto photo="moment" />
        <div className="moment-table" />
        <div className="moment-plate">
          <i />
          <i />
          <i />
        </div>
        <div className="moment-cup" />
        <div className="moment-note">
          a little
          <br />
          <em>something.</em>
        </div>
      </div>
      <div className="moment-copy">
        <h2 id="moment-title">
          Less scrolling.
          <br />
          <em>More sharing.</em>
        </h2>
        <p>
          Taruh ponselnya sebentar.
          <br />
          Ada cerita yang lebih manis di meja.
        </p>
      </div>
      <span className="moment-disclaimer">
        FOTO SUASANA REFERENSI / BUKAN PRODUK ALMA
      </span>
    </section>
  );
}

const journal = [
  {
    number: "01",
    title: "Di balik Alma.",
    caption: "Cerita orang dan tempat di balik setiap momen.",
    scene: "people",
    tag: "THE PEOPLE",
  },
  {
    number: "02",
    title: "Sebuah tanda ingat.",
    caption: "Inspirasi berbagi untuk orang-orang terdekat.",
    scene: "gift",
    tag: "THE GESTURE",
  },
  {
    number: "03",
    title: "Di meja bersama.",
    caption: "Ruang kecil untuk cerita yang panjang.",
    scene: "table",
    tag: "THE MOMENT",
  },
];

export function Journal() {
  const track = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState(0);
  const reduceMotion = useReducedMotion();
  function move(direction: number) {
    const next = Math.max(
      0,
      Math.min(journal.length - 1, position + direction),
    );
    const card = track.current?.children[next] as HTMLElement | undefined;
    if (card && track.current)
      track.current.scrollTo({
        left: card.offsetLeft - track.current.offsetLeft,
        behavior: reduceMotion ? "instant" : "smooth",
      });
    setPosition(next);
  }
  return (
    <section
      className="journal-section section-light"
      aria-labelledby="journal-title"
    >
      <div className="journal-heading">
        <div>
          <span className="eyebrow">08 / THE ALMA JOURNAL</span>
          <h2 id="journal-title">
            Beyond the jar<span className="accent">.</span>
          </h2>
        </div>
        <div className="journal-arrows">
          <button
            aria-label="Cerita sebelumnya"
            disabled={position === 0}
            onClick={() => move(-1)}
          >
            ←
          </button>
          <button
            aria-label="Cerita berikutnya"
            disabled={position === journal.length - 1}
            onClick={() => move(1)}
          >
            →
          </button>
        </div>
      </div>
      <p className="journal-intro">
        Rencana cerita dari keseharian Alma. Konten asli akan dikurasi bersama
        tim—bukan unggahan atau testimoni pelanggan.
      </p>
      <div
        className="journal-track"
        ref={track}
        onScroll={() => {
          const element = track.current;
          if (!element) return;
          const children = Array.from(element.children) as HTMLElement[];
          const closest = children.reduce(
            (best, card, i) =>
              Math.abs(
                card.offsetLeft - element.offsetLeft - element.scrollLeft,
              ) <
              Math.abs(
                children[best].offsetLeft -
                  element.offsetLeft -
                  element.scrollLeft,
              )
                ? i
                : best,
            0,
          );
          setPosition(closest);
        }}
      >
        {journal.map((entry) => (
          <article key={entry.number} className="journal-card">
            <div className={`journal-art journal-${entry.scene}`}>
              <span className="eyebrow">ALMA JOURNAL / {entry.number}</span>
              <div className="journal-shape" aria-hidden="true" />
              <strong>
                {entry.tag.split(" ")[0]}
                <br />
                <em>{entry.tag.split(" ")[1]}.</em>
              </strong>
              <span className="journal-placeholder">
                PLACEHOLDER EDITORIAL — BUKAN FOTO ASLI
              </span>
            </div>
            <div className="journal-card-heading">
              <h3>{entry.title}</h3>
              <span aria-hidden="true">↗</span>
            </div>
            <p>{entry.caption}</p>
          </article>
        ))}
      </div>
      <a
        className="text-link"
        href="https://www.instagram.com/alma.cookies/"
        target="_blank"
        rel="noreferrer"
      >
        Lihat cerita asli di @alma.cookies ↗
      </a>
    </section>
  );
}
