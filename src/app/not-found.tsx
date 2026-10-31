import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="not-found">
      <span className="eyebrow">ALMA COOKIES / 404</span>
      <h1>
        Sepertinya
        <br />
        terselip.
      </h1>
      <p>Halaman yang kamu cari tidak ditemukan.</p>
      <Link href="/" className="button button-light">
        Kembali ke beranda ↗
      </Link>
    </main>
  );
}
