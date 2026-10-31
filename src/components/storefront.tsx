"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import * as Accordion from "@radix-ui/react-accordion";
import { MotionConfig, motion } from "motion/react";
import { collections } from "@/lib/collections";
import { ProductArt } from "./product-art";
import {
  BrandStrip,
  FeaturedCollection,
  InsideJar,
  Ritual,
  SharingMoment,
  Journal,
} from "./editorial-sections";

const storageKey = "alma-preview-saved";
const savedEvent = "alma-saved-change";
const emptySnapshot = () => "[]";
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(savedEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(savedEvent, callback);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(storageKey) || "[]";
  } catch {
    return "[]";
  }
}
function useSaved() {
  const raw = useSyncExternalStore(subscribe, snapshot, emptySnapshot);
  let saved: string[] = [];
  try {
    const value: unknown = JSON.parse(raw);
    if (Array.isArray(value))
      saved = value.filter(
        (slug): slug is string =>
          typeof slug === "string" &&
          collections.some((item) => item.slug === slug),
      );
  } catch {
    /* Ignore invalid local data. */
  }
  function toggle(slug: string) {
    const next = saved.includes(slug)
      ? saved.filter((item) => item !== slug)
      : [...saved, slug];
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(savedEvent));
    } catch {
      /* Surface storage failure in the live status below. */
    }
  }
  return { saved, toggle };
}

export function Arrow() {
  return <span aria-hidden="true">↗</span>;
}

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Alma Cookies — beranda">
      <strong>
        ALMA<span>®</span>
      </strong>
      <small>COOKIES</small>
    </Link>
  );
}

function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={false}
      whileInView={{ y: [16, 0] }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { saved, toggle } = useSaved();
  return (
    <>
      <a className="skip-link" href="#main">
        Langsung ke konten
      </a>
      <div className="preview-bar">
        DESIGN PREVIEW <span>·</span> Foto referensi, bukan produk Alma. Belum
        menerima pesanan.
      </div>
      <header className="header">
        <Brand />
        <nav className="desktop-nav" aria-label="Navigasi utama">
          <Link href="/#koleksi">Koleksi</Link>
          <Link href="/#bingkisan">Bingkisan</Link>
          <Link href="/#cerita">Tentang Alma</Link>
        </nav>
        <div className="header-actions">
          <Dialog.Root>
            <Dialog.Trigger className="saved-trigger">
              Pilihan saya{" "}
              <span className="count">
                {saved.length.toString().padStart(2, "0")}
              </span>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="overlay" />
              <Dialog.Content className="sheet">
                <div className="sheet-top">
                  <span className="eyebrow">YOUR LITTLE COLLECTION</span>
                  <Dialog.Close
                    className="icon-button"
                    aria-label="Tutup pilihan"
                  >
                    ×
                  </Dialog.Close>
                </div>
                <Dialog.Title>
                  Pilihan saya<span className="accent">.</span>
                </Dialog.Title>
                <Dialog.Description>
                  Simpan inspirasi koleksi di perangkat ini. Ini bukan keranjang
                  belanja atau konfirmasi pesanan.
                </Dialog.Description>
                <div className="saved-list">
                  {saved.length === 0 ? (
                    <p>
                      Belum ada pilihan. Jelajahi koleksi dan simpan yang
                      menarik perhatianmu.
                    </p>
                  ) : (
                    saved.map((slug) => {
                      const item = collections.find(
                        (entry) => entry.slug === slug,
                      )!;
                      return (
                        <div className="saved-item" key={slug}>
                          <div className="saved-art">
                            <ProductArt tone={item.tone} />
                          </div>
                          <div>
                            <Link href={`/koleksi/${slug}`}>{item.name}</Link>
                            <small>Konsep koleksi · Harga belum tersedia</small>
                            <button
                              className="text-button"
                              onClick={() => toggle(slug)}
                            >
                              Hapus pilihan
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                <a
                  className="button button-dark"
                  href="https://www.instagram.com/alma.cookies/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Kunjungi Instagram Alma <Arrow />
                </a>
                <p className="fine-print">
                  Informasi produk dan pemesanan akan mengikuti konfirmasi tim
                  Alma.
                </p>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Dialog.Trigger
              className="mobile-menu icon-button"
              aria-label="Buka navigasi"
            >
              ☰
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="overlay" />
              <Dialog.Content className="sheet menu-sheet">
                <div className="sheet-top">
                  <Dialog.Title>Jelajahi Alma</Dialog.Title>
                  <Dialog.Close
                    className="icon-button"
                    aria-label="Tutup navigasi"
                  >
                    ×
                  </Dialog.Close>
                </div>
                <Dialog.Description>Pilih bagian website.</Dialog.Description>
                <nav aria-label="Navigasi seluler">
                  {[
                    ["Koleksi", "/#koleksi"],
                    ["Bingkisan", "/#bingkisan"],
                    ["Tentang Alma", "/#cerita"],
                  ].map(([label, href]) => (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMenuOpen(false)}
                    >
                      {label}
                      <Arrow />
                    </Link>
                  ))}
                </nav>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
      </header>
    </>
  );
}

export function SaveButton({ slug }: { slug: string }) {
  const { saved, toggle } = useSaved();
  const [status, setStatus] = useState("");
  const selected = saved.includes(slug);
  return (
    <>
      <button
        className={`save-button ${selected ? "is-saved" : ""}`}
        aria-pressed={selected}
        onClick={() => {
          toggle(slug);
          setStatus(
            snapshot().includes(`"${slug}"`) !== selected
              ? "Pilihan diperbarui."
              : "Penyimpanan tidak tersedia. Izinkan penyimpanan browser untuk menyimpan pilihan.",
          );
        }}
      >
        {selected ? "Tersimpan ✓" : "Simpan pilihan +"}
      </button>
      <span className="sr-only" role="status">
        {status}
      </span>
    </>
  );
}

const faqs = [
  [
    "Bagaimana cara memesan?",
    "Website ini masih berupa preview desain dan belum menerima transaksi. Untuk informasi terbaru mengenai produk dan cara pemesanan, kunjungi akun Instagram resmi @alma.cookies.",
  ],
  [
    "Apakah koleksi dan harga sudah tersedia?",
    "Nama koleksi dan foto referensi pada preview ini adalah contoh tata letak, bukan katalog final atau produk Alma. Nama produk, rasa, ukuran, harga, serta ketersediaan perlu dikonfirmasi oleh tim Alma.",
  ],
  [
    "Bagaimana dengan pengiriman dan preorder?",
    "Area pengiriman, biaya, jadwal preorder, dan waktu persiapan belum dipublikasikan di website ini. Konfirmasikan informasi tersebut langsung dengan tim Alma sebelum memesan.",
  ],
  [
    "Di mana informasi bahan dan alergen?",
    "Informasi bahan, alergen, penyimpanan, dan masa simpan akan ditambahkan dari data resmi setiap produk. Jika memiliki alergi atau kebutuhan khusus, tanyakan langsung kepada tim Alma sebelum membeli.",
  ],
];

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-top">
        <div>
          <span className="eyebrow">A LITTLE SOMETHING, SHARED.</span>
          <h2>
            Hal kecil.
            <br />
            Arti yang besar.
          </h2>
        </div>
        <a
          href="https://www.instagram.com/alma.cookies/"
          target="_blank"
          rel="noreferrer"
          className="footer-social"
        >
          Temui kami di Instagram <Arrow />
          <span>@alma.cookies</span>
        </a>
      </div>
      <div className="footer-bottom">
        <Brand />
        <span>© {new Date().getFullYear()} Alma Cookies</span>
        <Link href="/#informasi">Informasi pemesanan ↗</Link>
        <span className="preview-label">Design preview — bukan toko aktif</span>
      </div>
    </footer>
  );
}

export function Storefront() {
  const [filter, setFilter] = useState("all");
  const [giftView, setGiftView] = useState<"gift" | "classic">("gift");
  const visible = collections.filter(
    (item) => filter === "all" || item.category === filter,
  );
  return (
    <MotionConfig reducedMotion="user">
      <Header />
      <main id="main">
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">
              <span className="tiny-star">✳</span> ALMA COOKIES / UNTUK MOMEN
              BERARTI
            </span>
            <h1>
              Kebaikan kecil,
              <br />
              untuk <em>dibagikan.</em>
            </h1>
            <p>
              Ada banyak cara menunjukkan perhatian.
              <br />
              Mulai dari sesuatu yang sederhana.
            </p>
            <a className="button button-light" href="#koleksi">
              Jelajahi koleksi <Arrow />
            </a>
            <div className="hero-caption">
              <span className="fine-line" />
              SEDIKIT MANIS. BANYAK MAKNA.
            </div>
          </div>
          <div className="hero-visual">
            <ProductArt hero />
            <span className="visual-note">STUDI FOTO / BUKAN PRODUK ALMA</span>
            <div className="hero-index">
              <span>01 / 03</span>
              <span>THE ART OF SHARING</span>
            </div>
          </div>
          <div className="hero-bottom">
            <span>BAHAGIA ITU LEBIH HANGAT KETIKA DIBAGI.</span>
            <a href="#koleksi" aria-label="Lihat koleksi di bawah">
              SCROLL TO EXPLORE ↓
            </a>
          </div>
        </section>
        <BrandStrip />
        <section className="collection section-light" id="koleksi">
          <Reveal>
            <div className="section-intro">
              <div>
                <span className="eyebrow">01 / THE COLLECTION</span>
                <h2>
                  Temukan pilihanmu<span className="accent">.</span>
                </h2>
              </div>
              <p>
                Untuk dinikmati sendiri.
                <br />
                Atau jadi alasan untuk berbagi.
              </p>
            </div>
          </Reveal>
          <div className="collection-toolbar">
            <div className="filters" aria-label="Filter koleksi">
              {[
                ["all", "Semua koleksi"],
                ["jar", "Toples"],
                ["gift", "Bingkisan"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  aria-pressed={filter === key}
                  onClick={() => setFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="collection-total" role="status">
              {visible.length.toString().padStart(2, "0")} KONSEP KOLEKSI
            </span>
          </div>
          <div className="product-grid">
            {visible.map((item) => (
              <article key={item.slug} className="product-card">
                <Link
                  href={`/koleksi/${item.slug}`}
                  className={`product-image tone-${item.tone}`}
                  aria-label={`Lihat konsep ${item.name}`}
                >
                  <ProductArt tone={item.tone} />
                  <span className="image-number">Nº {item.number}</span>
                  <span className="image-arrow" aria-hidden="true">
                    ↗
                  </span>
                  <span className="image-disclaimer">FOTO REFERENSI</span>
                </Link>
                <div className="product-meta">
                  <span>
                    {item.category === "gift"
                      ? "GIFTING CONCEPT"
                      : "JAR COLLECTION CONCEPT"}
                  </span>
                  <span>ALMA / {item.number}</span>
                </div>
                <h3>
                  <Link href={`/koleksi/${item.slug}`}>{item.name}</Link>
                </h3>
                <p>{item.caption}</p>
                <div className="product-action">
                  <span>Detail & harga menyusul</span>
                  <SaveButton slug={item.slug} />
                </div>
              </article>
            ))}
          </div>
          <p className="catalog-note">
            Preview tata letak — nama, foto referensi, dan format koleksi di
            atas bukan katalog produk final.
          </p>
        </section>
        <FeaturedCollection />
        <InsideJar />
        <Ritual />
        <section id="bingkisan" className="gifting">
          <div className="gift-visual">
            <div className={`gift-art-frame tone-${giftView}`}>
              <ProductArt tone={giftView} />
            </div>
            <div
              className="gift-controls"
              aria-label="Tampilan konsep bingkisan"
            >
              <button
                aria-pressed={giftView === "gift"}
                onClick={() => setGiftView("gift")}
              >
                01 / Bingkisan
              </button>
              <button
                aria-pressed={giftView === "classic"}
                onClick={() => setGiftView("classic")}
              >
                02 / Detail toples
              </button>
            </div>
            <span className="visual-note">
              REFERENSI STYLING · BUKAN KEMASAN FINAL
            </span>
          </div>
          <Reveal className="gift-copy">
            <span className="eyebrow">05 / BETTER WHEN SHARED</span>
            <h2>
              Bukan sekadar
              <br />
              sebuah <em>bingkisan.</em>
            </h2>
            <p>
              Untuk ucapan terima kasih yang tak selalu terucap. Untuk
              orang-orang yang membuat hari terasa lebih hangat.
            </p>
            <Link
              href="/koleksi/bingkisan-alma"
              className="button button-outline"
            >
              Jelajahi konsep bingkisan <Arrow />
            </Link>
            <div className="gift-footnote">
              <span>✳</span>
              <p>
                Perhatian kecil.
                <br />
                Kesan yang tinggal lebih lama.
              </p>
            </div>
          </Reveal>
        </section>
        <SharingMoment />
        <section className="story section-light" id="cerita">
          <Reveal>
            <span className="eyebrow">07 / A NOTE FROM ALMA</span>
            <div className="story-layout">
              <h2>
                Yang manis
                <br />
                bukan hanya
                <br />
                <em>cookies-nya.</em>
              </h2>
              <div className="story-copy">
                <span className="story-star" aria-hidden="true">
                  ✳
                </span>
                <p className="large-copy">
                  Tapi juga momen ketika kita duduk bersama, membuka toples, dan
                  mulai bercerita.
                </p>
                <p>
                  Alma ingin hadir dalam momen-momen kecil itu. Sebagai teman
                  berbagi, sebagai tanda ingat, atau sekadar alasan untuk
                  menyapa.
                </p>
                <p className="fine-print">
                  Konsep narasi brand — menunggu persetujuan tim Alma.
                </p>
                <a
                  className="text-link"
                  href="https://www.instagram.com/alma.cookies/"
                  target="_blank"
                  rel="noreferrer"
                >
                  Lebih dekat dengan Alma <Arrow />
                </a>
              </div>
            </div>
          </Reveal>
        </section>
        <Journal />
        <section className="information section-light" id="informasi">
          <div>
            <span className="eyebrow">A FEW THINGS TO KNOW</span>
            <h2>
              Sebelum
              <br />
              berbagi.
            </h2>
            <p>Informasi yang perlu kamu tahu.</p>
          </div>
          <Accordion.Root type="single" collapsible className="faq">
            {faqs.map(([question, answer], i) => (
              <Accordion.Item value={`faq-${i}`} key={question}>
                <Accordion.Header>
                  <Accordion.Trigger>
                    <span>{question}</span>
                    <span className="faq-plus" aria-hidden="true">
                      +
                    </span>
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content>
                  <p>{answer}</p>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </section>
      </main>
      <Footer />
    </MotionConfig>
  );
}
