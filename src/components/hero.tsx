"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { photoReferences } from "@/lib/photo-references";

const slides = [
  { photo: "hero", label: "Satu toples, banyak cerita." },
  { photo: "detail", label: "Nikmati setiap detail kecil." },
  { photo: "gift", label: "Sebuah tanda perhatian." },
] as const;

export function Hero() {
  const [index, setIndex] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const reduceMotion = useReducedMotion();
  const slide = slides[index];
  const photo = photoReferences[slide.photo];
  function move(direction: number) {
    setIndex(
      (current) => (current + direction + slides.length) % slides.length,
    );
  }

  return (
    <section
      className="hero hero-gallery"
      aria-label="Inspirasi Alma"
      aria-roledescription="carousel"
    >
      <div
        className={`hero-visual hero-background hero-photo-${slide.photo}`}
        onTouchStart={(event) => {
          start.current = {
            x: event.changedTouches[0].clientX,
            y: event.changedTouches[0].clientY,
          };
        }}
        onTouchEnd={(event) => {
          if (!start.current) return;
          const dx = event.changedTouches[0].clientX - start.current.x;
          const dy = event.changedTouches[0].clientY - start.current.y;
          if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5)
            move(dx < 0 ? 1 : -1);
          start.current = null;
        }}
      >
        <motion.div
          className="hero-image-layer"
          key={slide.photo}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45 }}
        >
          <Image
            src={`/references/${photo.id}.jpg`}
            alt={`Foto referensi stok, bukan produk Alma: ${photo.alt}`}
            fill
            sizes="100vw"
            preload={index === 0}
          />
        </motion.div>
      </div>
      <div className="hero-copy">
        <span className="eyebrow">ALMA COOKIES / UNTUK MOMEN BERARTI</span>
        <h1>
          Kebaikan kecil.
          <br />
          <em>Untuk dibagikan.</em>
        </h1>
        <a className="button hero-cta" href="#koleksi">
          Jelajahi koleksi <span aria-hidden="true">↗</span>
        </a>
      </div>
      <div className="hero-gallery-footer">
        <div
          className="hero-progress"
          role="group"
          aria-label="Pilih foto hero"
        >
          {slides.map((item, i) => (
            <button
              key={item.photo}
              aria-label={`Foto ${i + 1}: ${item.label}`}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              <span />
            </button>
          ))}
        </div>
        <span className="hero-reference">
          FOTO REFERENSI · BUKAN PRODUK ALMA
        </span>
        <div className="hero-gallery-navigation">
          <span
            className="hero-slide-status"
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <span className="sr-only">{slide.label} Foto </span>
            {String(index + 1).padStart(2, "0")} / 03
          </span>
          <button aria-label="Foto hero sebelumnya" onClick={() => move(-1)}>
            ←
          </button>
          <button aria-label="Foto hero berikutnya" onClick={() => move(1)}>
            →
          </button>
        </div>
      </div>
    </section>
  );
}
