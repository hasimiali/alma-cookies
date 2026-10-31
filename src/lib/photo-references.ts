export const photoReferences = {
  hero: {
    id: 6150654,
    author: "cottonbro studio",
    page: "a-woman-holding-a-broken-cookie-6150654",
    alt: "Tangan mematahkan cookie di atas toples kaca berisi cookies",
    brief:
      "Hero: potret toples Alma dan cookies pada latar charcoal. Cahaya samping lembut, label terbaca. Ambil portrait 4:5 dan landscape 3:2 dengan ruang kosong untuk headline.",
  },
  classic: {
    id: 4078173,
    author: "Anna Guerrero",
    page: "person-holding-clear-glass-jar-with-cookies-4078173",
    alt: "Toples kaca berisi biscotti dipegang dengan tangan",
    brief:
      "Katalog: foto toples asli pada sudut 3/4, label menghadap kamera. Latar ivory, softbox dari kiri. Rasio 4:5; samakan jarak kamera untuk seluruh produk. Tambahkan foto cookies di luar toples.",
  },
  cocoa: {
    id: 4078165,
    author: "Anna Guerrero",
    page: "person-holding-glass-cookie-jar-4078165",
    alt: "Toples kaca penuh almond crisps pada latar netral",
    brief:
      "Detail: foto dari atas dan macro tekstur cookies asli. Cahaya menyamping, latar gelap. Rasio 1:1 dan 4:5. Jangan meniru jenis cookies referensi bila berbeda dari produk Alma.",
  },
  gift: {
    id: 13461806,
    author: "Cristina Tiris",
    page: "a-box-of-cookies-with-creative-designs-13461806",
    alt: "Box hadiah terbuka berisi cookies dekoratif bertema Easter",
    brief:
      "Gifting: foto hamper Alma tertutup dan terbuka dengan kamera, cahaya, serta posisi sama. Rasio 4:5; isi paket terlihat jelas. Referensi menunjukkan box cookies, bukan tema dekorasi atau paket Alma.",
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
    id: 4110528,
    author: "Polina Tankilevitch",
    page: "a-person-holding-a-chocolate-chip-cookies-4110528",
    alt: "Tangan mematahkan cookies di atas piring keramik",
    brief:
      "Ritual: ambil tiga foto asli berurutan—tangan membuka toples, menata cookies di piring, lalu membagikan. Kamera top-down tetap, cahaya konsisten, rasio 4:3. Foto stok ini hanya referensi framing, bukan proses produksi Alma.",
  },
  detail: {
    id: 6150649,
    author: "cottonbro studio",
    page: "a-woman-breaking-a-cookie-6150649",
    alt: "Detail tangan mematahkan cookie di atas toples",
    brief:
      "Ambil macro tekstur cookies Alma dengan cahaya samping dan latar sederhana, rasio 4:5.",
  },
  serve: {
    id: 4187560,
    author: "Polina Tankilevitch",
    page: "close-up-photo-of-cookies-on-a-ceramic-plate-4187560",
    alt: "Cookies disajikan di atas piring keramik",
    brief:
      "Foto sajian cookies Alma di piring dari atas dan sudut 45 derajat, rasio 1:1 dan 4:3.",
  },
  take: {
    id: 6150645,
    author: "cottonbro studio",
    page: "woman-in-white-long-sleeves-holding-a-brown-cookie-6150645",
    alt: "Tangan mengambil cookie dari toples kaca",
    brief:
      "Foto tangan mengambil cookies Alma dari toples, tanpa wajah model; rasio 4:5.",
  },
} as const;

export type PhotoKey = keyof typeof photoReferences;
