export type Collection = {
  slug: string;
  number: string;
  name: string;
  category: "jar" | "gift";
  caption: string;
  description: string;
  tone: "classic" | "cocoa" | "gift";
};

// Layout concepts only. Replace with verified catalog data before enabling orders.
export const collections: Collection[] = [
  {
    slug: "toples-klasik",
    number: "01",
    name: "Toples Klasik",
    category: "jar",
    caption: "Satu toples, banyak cerita.",
    description:
      "Konsep tampilan untuk koleksi toples Alma. Nama produk, pilihan rasa, berat bersih, harga, dan ketersediaan akan ditambahkan setelah dikonfirmasi.",
    tone: "classic",
  },
  {
    slug: "toples-pilihan",
    number: "02",
    name: "Toples Pilihan",
    category: "jar",
    caption: "Teman untuk jeda yang manis.",
    description:
      "Konsep tampilan kedua untuk koleksi toples. Foto stok hanya referensi fotografi, bukan produk Alma dan tidak mewakili rasa atau kemasan yang telah dikonfirmasi.",
    tone: "cocoa",
  },
  {
    slug: "bingkisan-alma",
    number: "03",
    name: "Bingkisan Alma",
    category: "gift",
    caption: "Sebuah perhatian, dalam bingkisan.",
    description:
      "Konsep presentasi bingkisan Alma. Isi paket, desain kemasan, personalisasi, harga, dan jadwal pemesanan perlu dikonfirmasi sebelum tersedia untuk dibeli.",
    tone: "gift",
  },
];
