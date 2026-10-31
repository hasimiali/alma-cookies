import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { collections } from "@/lib/collections";
import { ProductArt } from "@/components/product-art";
import { Header, Footer, SaveButton } from "@/components/storefront";

export function generateStaticParams() {
  return collections.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = collections.find((entry) => entry.slug === slug);
  return {
    title: item
      ? `${item.name} — Konsep koleksi | Alma Cookies`
      : "Koleksi tidak ditemukan",
  };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = collections.find((entry) => entry.slug === slug);
  if (!item) notFound();
  return (
    <>
      <Header />
      <main id="main" className="detail-page section-light">
        <Link href="/#koleksi" className="text-link">
          ← Kembali ke koleksi
        </Link>
        <div className="detail-grid">
          <div className={`detail-art tone-${item.tone}`}>
            <ProductArt tone={item.tone} />
            <span className="image-disclaimer">
              ILUSTRASI KONSEP — BUKAN FOTO PRODUK
            </span>
          </div>
          <div className="detail-copy">
            <span className="eyebrow">ALMA / CONCEPT Nº {item.number}</span>
            <h1>
              {item.name}
              <span className="accent">.</span>
            </h1>
            <p className="large-copy">{item.caption}</p>
            <p>{item.description}</p>
            <dl className="product-facts">
              <div>
                <dt>Status</dt>
                <dd>Konsep desain, belum dijual</dd>
              </div>
              <div>
                <dt>Harga & ukuran</dt>
                <dd>Menunggu konfirmasi</dd>
              </div>
              <div>
                <dt>Bahan & alergen</dt>
                <dd>Menunggu informasi resmi</dd>
              </div>
            </dl>
            <SaveButton slug={slug} />
            <p className="fine-print">
              Menyimpan pilihan tidak membuat pesanan. Tidak ada pembayaran atau
              checkout pada preview ini.
            </p>
            <a
              className="text-link"
              href="https://www.instagram.com/alma.cookies/"
              target="_blank"
              rel="noreferrer"
            >
              Informasi terbaru di Instagram ↗
            </a>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
