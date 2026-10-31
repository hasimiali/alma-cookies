export const photoReferences = {
  hero: {
    id: 230325,
    author: "Lisa Fotios",
    page: "macro-photography-of-pile-of-3-cookie-230325",
    alt: "Tumpukan cookies dengan pencahayaan dekat",
    brief:
      "Hero: potret toples Alma dan cookies pada latar charcoal. Cahaya samping lembut, label terbaca. Ambil portrait 4:5 dan landscape 3:2 dengan ruang kosong untuk headline.",
  },
  classic: {
    id: 301972,
    author: "Pixabay",
    page: "pile-of-chocolate-chip-cookies-301972",
    alt: "Cookies bertumpuk di atas kain dengan remah",
    brief:
      "Katalog: foto toples asli pada sudut 3/4, label menghadap kamera. Latar ivory, softbox dari kiri. Rasio 4:5; samakan jarak kamera untuk seluruh produk. Tambahkan foto cookies di luar toples.",
  },
  cocoa: {
    id: 9712236,
    author: "Perfect Lens",
    page: "chocolate-chip-cookies-on-flat-surface-9712236",
    alt: "Susunan cookies pada permukaan gelap",
    brief:
      "Detail: foto dari atas dan macro tekstur cookies asli. Cahaya menyamping, latar gelap. Rasio 1:1 dan 4:5. Jangan meniru jenis cookies referensi bila berbeda dari produk Alma.",
  },
  gift: {
    id: 13081138,
    author: "Nati",
    page: "a-chocolate-chip-cookies-on-a-wooden-board-13081138",
    alt: "Cookies di papan kayu dengan tali sebagai referensi styling",
    brief:
      "Gifting: foto ini hanya referensi material dan suasana, bukan contoh box. Foto hamper Alma tertutup dan terbuka dengan kamera, cahaya, serta posisi sama. Rasio 4:5; isi paket terlihat jelas. Jangan mengganti kemasan dengan styling stok.",
  },
  moment: {
    id: 9304008,
    author: "Kaique Lopes",
    page: "cookies-in-close-up-photography-9304008",
    alt: "Cookies dengan gelas susu di latar belakang",
    brief:
      "Lifestyle: meja dengan cookies Alma, minuman, dan tangan yang sedang berbagi. Cahaya jendela. Landscape 16:9 dengan 45% ruang kosong di kiri; ambil versi portrait terpisah. Bukan bukti rasa atau bahan produk.",
  },
  ritual: {
    id: 10353335,
    author: "Feyza Yıldırım",
    page: "close-up-shot-of-cookies-10353335",
    alt: "Cookies di cooling rack sebagai referensi sudut atas",
    brief:
      "Ritual: ambil tiga foto asli berurutan—tangan membuka toples, menata cookies di piring, lalu membagikan. Kamera top-down tetap, cahaya konsisten, rasio 4:3. Foto stok ini hanya referensi framing, bukan proses produksi Alma.",
  },
} as const;

export type PhotoKey = keyof typeof photoReferences;
