import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PhotoGuideMockup } from "@/components/photo-guide-mockup";
import { photoReferences, type PhotoKey } from "@/lib/photo-references";

export const metadata: Metadata = {
  title: "Panduan pemotretan — Alma Cookies",
  description:
    "Shot list, pengaturan foto produk, aset konfigurator, dan contoh mockup untuk pemotretan Alma Cookies.",
};

const shots: {
  id: string;
  photo: PhotoKey;
  title: string;
  use: string;
  ratio: string;
  instructions: string[];
  deliver: string;
}[] = [
  {
    id: "hero",
    photo: "hero",
    title: "01 / Hero — cerita utama",
    use: "Latar hero tiga slide: toples, detail kue, dan bingkisan. Headline berada di kiri; objek utama jangan tertutup teks.",
    ratio: "Desktop 16:9 / 21:9 · mobile 4:5 / 3:4",
    instructions: [
      "Potret landscape khusus dengan objek dominan di kanan dan ruang tenang sekitar 40–45% di kiri. Jangan hanya memotong foto portrait untuk desktop.",
      "Buat versi portrait terpisah: objek di tengah/atas, ruang untuk headline di bagian bawah. Sisakan ruang untuk navigasi atas dan kontrol bawah.",
      "Gunakan latar charcoal atau meja netral, cahaya samping lembut, serta toples dan kue Alma yang sebenarnya. Overlay gelap dibuat di website, bukan dibakar ke file.",
      "Ambil tiga cerita: toples berisi kue; close-up detail yang benar-benar mewakili produk; parcel terbuka dengan isinya. Jangan meniru tema dekorasi stok.",
    ],
    deliver:
      "hero-jar-desktop.jpg, hero-detail-desktop.jpg, hero-parcel-desktop.jpg + versi -mobile untuk ketiganya.",
  },
  {
    id: "catalog",
    photo: "classic",
    title: "02 / Katalog — bentuk dan label",
    use: "Kartu koleksi, halaman produk, spotlight toples. Utamakan perbandingan antarproduk yang konsisten.",
    ratio: "4:5 · tambahan 1:1",
    instructions: [
      "Gunakan tripod, lensa sekitar 50–85 mm ekuivalen full-frame, dan jarak yang sama untuk seluruh seri. Hindari kamera ultrawide karena bentuk toples bisa terdistorsi.",
      "Latar ivory polos, kamera setinggi bagian tengah toples. Foto depan sebagai standar; sudut 3/4 sebagai foto tambahan, bukan dicampur sebagai sudut utama.",
      "Pastikan tutup, dasar, dan label tidak terpotong; sisakan margin 10–15%. Label menghadap kamera dan terbaca, isi ditata sesuai jumlah/berat jual yang dikonfirmasi.",
      "Foto toples kosong serta setiap kombinasi toples × kue yang dijual. Jangan menampilkan jumlah isi yang lebih banyak hanya agar terlihat penuh.",
    ],
    deliver:
      "jar-{jarId}-empty-front.jpg, jar-{jarId}-{cookieId}-front.jpg, jar-{jarId}-{cookieId}-threequarter.jpg.",
  },
  {
    id: "detail",
    photo: "serve",
    title: "03 / Kue — isi dan tekstur",
    use: "Pilihan jenis kue, detail produk, dan bahan visual isi toples.",
    ratio: "1:1 / 4:5 · master tanpa crop ketat",
    instructions: [
      "Untuk tiap jenis, ambil satu kue utuh dari atas, sudut 45°, dan samping. Sertakan beberapa kue yang tersusun natural dengan skala konsisten.",
      "Ambil close-up tekstur dengan cahaya menyamping. Foto patahan hanya jika sesuai karakter asli produk; jangan menyiratkan tekstur atau bahan yang tidak ada.",
      "Bila membuat layer isi, foto di posisi kamera yang sama dengan toples. Piring dan tangan boleh untuk lifestyle, tetapi jangan disertakan pada aset transparan konfigurator.",
      "Potret kartu abu-abu/color checker di awal setiap setup. Warna keemasan atau gelap harus mengikuti produk, bukan filter berlebihan.",
    ],
    deliver:
      "cookie-{cookieId}-top.jpg, -angle.jpg, -texture.jpg; layer isi per jenis toples jika memilih jalur komposit.",
  },
  {
    id: "parcel",
    photo: "gift",
    title: "04 / Parcel — kemasan dan slot",
    use: "Katalog gifting dan konfigurator paket dengan jumlah/jenis toples tetap.",
    ratio: "4:5 untuk katalog · master landscape untuk komposit",
    instructions: [
      "Untuk setiap paket yang disetujui, catat nama paket, tipe/jumlah toples, dan urutan slot. Contoh Trio A+A+B di mockup hanya ilustrasi, bukan aturan produk final.",
      "Potret kemasan tertutup, terbuka dengan toples, dan kosong. Kamera, tripod, fokus, white balance, cahaya, dan posisi box tidak boleh bergeser di antara pengambilan layer.",
      "Untuk komposit, beri tanda posisi slot di alas yang tidak tampak pada hasil akhir. Dokumentasikan titik tengah dan skala tiap toples, serta bagian kemasan yang menutupi toples.",
      "Foto tambahan pita, bibir box, kartu ucapan kosong, dan tutup sebagai layer depan bila diperlukan. Gunakan kemasan Alma; dekorasi Easter pada contoh bukan arahan tema Alma.",
    ],
    deliver:
      "parcel-{parcelId}-closed.jpg, -open.jpg, -base.png, -foreground.png + slot-map.json berisi posisi/skala slot yang disepakati developer.",
  },
  {
    id: "lifestyle",
    photo: "moment",
    title: "05 / Penyajian & journal — suasana",
    use: "Ritual, sharing moment, dan kartu journal. Bukan bukti proses produksi atau cerita tim bila memakai model.",
    ratio: "16:9 + portrait 4:5 · ritual 4:3",
    instructions: [
      "Ambil rangkaian tangan mengambil kue dari toples, menata di piring, lalu berbagi. Pertahankan meja, cahaya, dan styling agar tampak satu rangkaian.",
      "Untuk banner sharing, sisakan ruang tenang di kiri. Untuk journal, ambil portrait dengan objek tidak terlalu dekat tepi agar aman saat crop.",
      "Gunakan foto pemilik/tim asli untuk cerita di balik Alma. Minta izin orang yang terlihat; jangan memakai model stok seolah-olah staf atau pelanggan Alma.",
      "Periksa latar, benda bermerek lain, pantulan wajah, dan data pribadi. Hindari properti yang bisa menimbulkan klaim bahan atau paket yang tidak dijual.",
    ],
    deliver:
      "ritual-take.jpg, -serve.jpg, -share.jpg; journal-serving.jpg, -gifting.jpg, -table.jpg; team/shop hanya bila disetujui.",
  },
];

export default function PhotographyGuide() {
  return (
    <main className="photo-guide-page" id="main">
      <header className="guide-header">
        <Link href="/">← Kembali ke Alma</Link>
        <span>ALMA / PRODUCTION GUIDE</span>
        <a href="#checklist">Checklist akhir ↓</a>
      </header>
      <section className="guide-intro">
        <span className="eyebrow">UNTUK FOTOGRAFER, STYLIST & TIM ALMA</span>
        <h1>
          Panduan
          <br />
          <em>pemotretan.</em>
        </h1>
        <p>
          Dari foto hero sampai isi toples yang bisa berubah. Panduan ini
          menjelaskan gambar yang perlu disiapkan, cara mengambilnya, dan
          bagaimana asetnya digunakan di website.
        </p>
        <aside>
          Foto yang ditampilkan di halaman ini adalah contoh stok yang sedang
          digunakan di website, bukan produk, resep, kemasan, atau tim Alma.
          Mockup toples/parcel adalah ilustrasi kebutuhan pemotretan. Seluruh
          angka teknis di bawah merupakan rekomendasi awal; uji satu set sebelum
          produksi penuh.
        </aside>
        <nav aria-label="Bagian panduan foto">
          <a href="#setup">Persiapan</a>
          <a href="#shot-list">Shot list & contoh</a>
          <a href="#mockup">Mockup interaktif</a>
          <a href="#workflow">Aset konfigurator</a>
          <a href="#delivery">Penyerahan file</a>
          <a href="#sources">Sumber foto</a>
        </nav>
      </section>
      <section className="guide-section" id="setup">
        <span className="eyebrow">SEBELUM MEMOTRET</span>
        <h2>Kunci setup, baru ganti produk.</h2>
        <div className="guide-grid">
          <article>
            <h3>Kamera & konsistensi</h3>
            <ul>
              <li>
                Tripod + tanda posisi meja dan kaki tripod. Catat tinggi kamera,
                jarak, focal length, dan sudut untuk setiap setup.
              </li>
              <li>
                Mode manual; mulai dari ISO 100–200 dan f/8–f/11 untuk produk,
                lalu sesuaikan dengan kamera/lensa. Atur shutter sesuai cahaya;
                cek ketajaman seluruh toples.
              </li>
              <li>
                Kunci white balance dan fokus pada seri komposit. Ambil RAW bila
                tersedia; simpan master tanpa crop.
              </li>
              <li>
                Jangan mengubah ukuran produk secara tidak proporsional agar pas
                di frame.
              </li>
            </ul>
          </article>
          <article>
            <h3>Cahaya & refleksi kaca</h3>
            <ul>
              <li>
                Softbox besar atau jendela dengan diffuser di samping 45°,
                reflector putih di sisi berlawanan.
              </li>
              <li>
                Gunakan kartu hitam/putih untuk membentuk tepi kaca. Matikan
                lampu ruangan berbeda warna dan hindari flash langsung.
              </li>
              <li>
                Bersihkan kaca, tutup, label, dan sidik jari setiap pergantian
                isi. Cek pantulan fotografer serta highlight yang menutup label.
              </li>
              <li>
                Toples transparan jangan langsung diekspor dengan background
                remover otomatis tanpa retouch; kaca tetap perlu pantulan dan
                ketebalan yang masuk akal.
              </li>
            </ul>
          </article>
        </div>
      </section>
      <section className="guide-section" id="shot-list">
        <span className="eyebrow">SHOT LIST / CONTOH DARI WEBSITE</span>
        <h2>Satu fungsi, satu komposisi.</h2>
        <div className="guide-shots">
          {shots.map((shot) => {
            const photo = photoReferences[shot.photo];
            return (
              <article
                className="guide-shot"
                id={`shot-${shot.id}`}
                key={shot.id}
              >
                <figure>
                  <div className={`guide-example guide-example-${shot.id}`}>
                    <Image
                      src={`/references/${photo.id}.jpg`}
                      alt={`Contoh komposisi: ${photo.alt}`}
                      fill
                      sizes="(max-width: 760px) 100vw, 45vw"
                    />
                    <span>CONTOH WEBSITE · BUKAN PRODUK ALMA</span>
                    {shot.id === "hero" && (
                      <div className="guide-hero-layout">
                        AREA HEADLINE
                        <br />
                        <strong>
                          Kebaikan kecil.
                          <br />
                          Untuk dibagikan.
                        </strong>
                        <span>Jelajahi koleksi ↗</span>
                      </div>
                    )}
                  </div>
                  <figcaption>
                    {photo.author} / Pexels · {shot.ratio}
                  </figcaption>
                </figure>
                <div>
                  <h3>{shot.title}</h3>
                  <p>{shot.use}</p>
                  <ol>
                    {shot.instructions.map((instruction) => (
                      <li key={instruction}>{instruction}</li>
                    ))}
                  </ol>
                  <p className="guide-callout">
                    <strong>File yang diminta</strong>
                    <br />
                    {shot.deliver}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className="guide-section" id="mockup">
        <span className="eyebrow">COBA HUBUNGAN ASET & PILIHAN</span>
        <h2>Mockup yang sama dengan konfigurator.</h2>
        <p>
          Simulasi menggunakan komponen gambar toples yang sama dengan halaman
          toko. Perubahan isi di bawah tidak menyimpan racikan atau mengubah
          katalog.
        </p>
        <PhotoGuideMockup />
      </section>
      <section className="guide-section" id="workflow">
        <span className="eyebrow">PILIH JALUR PRODUKSI SEBELUM SHOOT</span>
        <h2>Dua cara membuat isi berubah.</h2>
        <div className="guide-grid">
          <article>
            <h3>A / Foto setiap kombinasi</h3>
            <p>
              Rekomendasi awal untuk hasil realistis dengan risiko retouch lebih
              rendah.
            </p>
            <ol>
              <li>Tentukan semua jenis toples dan kue yang kompatibel.</li>
              <li>
                Potret setiap kombinasi dari sudut standar yang sama. Rumus
                kebutuhan: jumlah seluruh pasangan kompatibel, bukan otomatis
                semua toples × semua kue.
              </li>
              <li>
                Contoh saja: 2 toples × 3 kue yang semuanya kompatibel = 6 foto
                utama, ditambah 2 foto toples kosong.
              </li>
              <li>
                Developer menukar foto lengkap saat pilihan berubah. Untuk
                parcel, foto toples perlu dipisahkan dengan masking dan cocok
                perspektifnya, atau setiap konfigurasi parcel harus difoto
                terpisah.
              </li>
            </ol>
            <p className="guide-callout">
              Foto 3/4 katalog tidak otomatis cocok untuk slot parcel top-down.
              Buat setup kamera parcel tersendiri bila perspektifnya berbeda.
            </p>
          </article>
          <article>
            <h3>B / Komposisi layer</h3>
            <p>
              Lebih fleksibel, tetapi membutuhkan retoucher dan uji realisme
              kaca.
            </p>
            <ol>
              <li>
                Layer dasar: bentuk belakang toples dan bayangan yang konsisten.
              </li>
              <li>
                Layer isi: satu aset untuk setiap pasangan toples × kue,
                ditempatkan dalam mask area isi. Bukan sekadar pola kue yang
                diulang tanpa skala.
              </li>
              <li>
                Layer depan: kaca/refleksi, label, tutup, dan detail yang harus
                menutupi isi.
              </li>
              <li>
                Parcel: kemasan dasar → bayangan slot → toples per slot → bibir
                box/pita depan. Tentukan urutan tumpang tindih untuk tiap paket.
              </li>
            </ol>
            <p className="guide-callout">
              Serahkan layer pada kanvas dan titik acuan identik. PNG transparan
              biasa tidak menyimpan seluruh sifat refraksi kaca; retouch pada
              latar tujuan dan lakukan proof sebelum memotret katalog penuh.
            </p>
          </article>
        </div>
        <div
          className="guide-layer-diagram"
          aria-label="Urutan layer komposit dari belakang ke depan"
        >
          <span>01 / Kemasan & bayangan</span>
          <span>02 / Isi setiap toples</span>
          <span>03 / Kaca, label & tutup</span>
          <span>04 / Bibir box & pita</span>
        </div>
        <h3>Proof satu kombinasi terlebih dahulu</h3>
        <p>
          Uji satu toples dengan dua jenis kue, lalu satu parcel dengan dua
          slot. Periksa perubahan isi, tepi kaca, skala, bayangan, dan overlap
          pada desktop/mobile. Setujui hasil ini sebelum melanjutkan seluruh
          variasi. Visual SVG saat ini tidak otomatis menjadi fotorealistis
          hanya dengan mengunggah satu foto; mapping aset dan rendering frontend
          perlu diintegrasikan.
        </p>
      </section>
      <section className="guide-section" id="delivery">
        <span className="eyebrow">SPESIFIKASI PENYERAHAN</span>
        <h2>File rapi, integrasi lebih mudah.</h2>
        <div className="guide-grid">
          <article>
            <h3>Format & resolusi</h3>
            <ul>
              <li>
                Master RAW + TIFF/PSD berlayer jika ada retouch, disimpan di
                penyimpanan tim, bukan folder publik website.
              </li>
              <li>
                Master edit resolusi penuh; target awal sisi panjang ≥ 3000 px
                bila kamera memungkinkan. Hero desktop disarankan ≥ 2560 px
                lebar.
              </li>
              <li>
                Ekspor JPEG sRGB kualitas tinggi untuk foto utuh; PNG RGBA untuk
                layer transparan tanpa matte putih. Optimasi WebP/AVIF dilakukan
                untuk web setelah persetujuan.
              </li>
              <li>
                Layer satu kombinasi harus memiliki ukuran kanvas, alignment,
                dan skala identik. Jangan trim transparansi per file secara
                terpisah.
              </li>
              <li>
                Jangan menanam headline, harga, atau tombol di gambar. Label
                kemasan asli tetap boleh terlihat.
              </li>
            </ul>
          </article>
          <article>
            <h3>Penamaan & manifest</h3>
            <pre>{`alma-assets/\n  hero/hero-jar-desktop.jpg\n  jars/jar-a-empty-front.jpg\n  jars/jar-a-cookie-a-front.jpg\n  layers/jar-a/cookie-a-fill.png\n  layers/jar-a/front.png\n  parcels/parcel-duo/base.png\n  parcels/parcel-duo/foreground.png\n  catalog.csv\n  credits-and-consents/`}</pre>
            <p>
              <code>catalog.csv</code>: asset_id, filename, jar_id, cookie_id,
              parcel_id, view, slot_id, width, height, photographer,
              usage_permission. Pakai ID tetap yang disepakati tim; contoh A/B
              di sini bukan SKU produksi.
            </p>
          </article>
        </div>
      </section>
      <section className="guide-section guide-checklist" id="checklist">
        <span className="eyebrow">SEBELUM DISERAHKAN</span>
        <h2>Checklist persetujuan.</h2>
        <ul>
          {[
            "Daftar toples, jenis kue, kompatibilitas, serta jumlah/tipe slot setiap parcel disetujui tim Alma.",
            "Produk dan kemasan benar-benar milik Alma; label, jumlah isi, dan warna sesuai kenyataan.",
            "Foto depan dan semua kombinasi yang diminta lengkap; file kosong/terbuka/tertutup tersedia.",
            "Hero punya versi landscape dan portrait dengan safe area teks yang cukup.",
            "Layer transparan diuji di latar charcoal dan ivory; tidak ada pinggiran putih, isi bocor, atau refleksi aneh.",
            "Kaca bersih, label tajam, perspektif konsisten, dan semua slot parcel terbaca pada ukuran mobile.",
            "Master, ekspor, manifest, kredit, serta izin penggunaan foto orang sudah dikumpulkan.",
            "Proof satu kombinasi dan satu parcel sudah disetujui sebelum produksi massal.",
          ].map((item) => (
            <li key={item}>
              <span aria-hidden="true">□</span>
              {item}
            </li>
          ))}
        </ul>
      </section>
      <section className="guide-section" id="sources">
        <span className="eyebrow">KREDIT & BATASAN CONTOH</span>
        <h2>Sumber foto website.</h2>
        <p>
          Foto stok hanya contoh framing dan cahaya. Biscotti, kue cokelat,
          dekorasi Easter, dan model pada foto tidak menetapkan produk, tema,
          atau identitas tim Alma.{" "}
          <a
            href="https://www.pexels.com/license/"
            target="_blank"
            rel="noreferrer"
          >
            Baca lisensi Pexels ↗
          </a>
        </p>
        <ul className="guide-sources">
          {Object.entries(photoReferences).map(([key, photo]) => (
            <li key={key}>
              <a
                href={`https://www.pexels.com/photo/${photo.page}/`}
                target="_blank"
                rel="noreferrer"
              >
                {key} / {photo.author} · #{photo.id} ↗
              </a>
            </li>
          ))}
        </ul>
        <Link className="button button-dark" href="/#racik">
          Kembali ke konfigurator ↗
        </Link>
      </section>
    </main>
  );
}
