"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { photoReferences } from "@/lib/photo-references";

const slides = [
  {
    photo: "hero",
    label: "Satu toples, banyak cerita.",
    heading: "Kebaikan kecil.",
    emphasis: "Untuk dibagikan.",
    eyebrow: "ALMA COOKIES / UNTUK MOMEN BERARTI",
    cta: "Jelajahi koleksi",
    href: "#koleksi",
  },
  {
    photo: "detail",
    label: "Nikmati setiap detail kecil.",
    heading: "Jeda sejenak.",
    emphasis: "Nikmati momennya.",
    eyebrow: "ALMA COOKIES / LIHAT LEBIH DEKAT",
    cta: "Lihat lebih dekat",
    href: "#inside-the-jar",
  },
  {
    photo: "gift",
    label: "Sebuah tanda perhatian.",
    heading: "Sebuah perhatian.",
    emphasis: "Banyak makna.",
    eyebrow: "ALMA COOKIES / UNTUK ORANG TERDEKAT",
    cta: "Jelajahi bingkisan",
    href: "#bingkisan",
  },
] as const;

export function Hero() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [position, setPosition] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const reduceMotion = useReducedMotion();
  const slide = slides[index];
  function move(direction: number) {
    setDirection(direction);
    setPosition((current) => current + direction);
    setIndex(
      (current) => (current + direction + slides.length) % slides.length,
    );
  }
  function select(next: number) {
    if (next === index) return;
    const delta = (next - index + slides.length) % slides.length === 1 ? 1 : -1;
    setDirection(Math.sign(delta));
    setPosition((current) => current + delta);
    setIndex(next);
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
        onTouchCancel={() => {
          start.current = null;
        }}
      >
        {[-1, 0, 1].map((offset) => {
          const slot = position + offset;
          const item =
            slides[((slot % slides.length) + slides.length) % slides.length];
          const photo = photoReferences[item.photo];
          return (
            <motion.div
              className={`hero-image-layer hero-photo-${item.photo}`}
              key={slot}
              aria-hidden={offset !== 0}
              data-active={offset === 0}
              initial={false}
              animate={{ x: `${offset * 100}%` }}
              transition={{
                duration: reduceMotion ? 0 : 0.65,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <Image
                src={`/references/${photo.id}.jpg`}
                alt={photo.alt}
                fill
                sizes="100vw"
                preload={slot === 0}
              />
            </motion.div>
          );
        })}
      </div>
      <div className="hero-copy">
        <motion.div
          key={position}
          initial={false}
          animate={
            reduceMotion
              ? { x: 0, opacity: 1 }
              : { x: [direction * 28, 0], opacity: [0.4, 1] }
          }
          transition={{
            duration: reduceMotion ? 0 : 0.5,
            delay: reduceMotion ? 0 : 0.08,
          }}
        >
          <span className="eyebrow">{slide.eyebrow}</span>
          <h1>
            {slide.heading}
            <br />
            <em>{slide.emphasis}</em>
          </h1>
          <a className="button hero-cta" href={slide.href}>
            {slide.cta} <span aria-hidden="true">↗</span>
          </a>
        </motion.div>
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
              onClick={() => select(i)}
            >
              <span />
            </button>
          ))}
        </div>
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
