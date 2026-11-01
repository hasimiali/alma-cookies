// Public selling data only. Source: Alma 2026 workbook. Private recipes/HPP are
// intentionally excluded. Ambiguous prices/net weights are withheld.
export type Catalog = {
  version: string;
  cookies: { id: string; name: string }[];
  jars: { id: string; name: string; code: string }[];
  variants: {
    id: string;
    cookieId: string;
    jarId: string;
    grams: number;
    price: number;
  }[];
  parcels: {
    id: string;
    name: string;
    jars: string[];
    packagingPrice: number;
  }[];
};
const jars = [
  ["hexa", "Hexa", "HEXA 800SL"],
  ["besar", "Kaca besar", "MHF-150SL"],
  ["sedang", "Kaca sedang", "TPF-8SL"],
  ["kecil", "Kaca kecil", "SQR-06L SL"],
  ["bulat", "Kaca bulat kecil", "MH 75 SL"],
  ["langsing", "Kaca langsing", "TPA 1000PGL"],
  ["mika-besar", "Mika bulat besar", ""],
  ["mika-kecil", "Mika bulat kecil", ""],
  ["tabung", "Mika tabung", ""],
].map(([id, name, code]) => ({ id, name, code }));
// Pairs are [grams, IDR]. Null means intentionally withheld, not out of stock.
const rows: [string, string, ([number, number] | null)[]][] = [
  [
    "cookie-7",
    "Coklat Keju",
    [
      [400, 97000],
      [920, 202000],
      [650, 152000],
      [330, 79000],
      [400, 94000],
      [530, 120000],
      [500, 102000],
      [260, 56000],
      [300, 64000],
    ],
  ],
  [
    "cookie-8",
    "Coklat Kacang",
    [
      [400, 97000],
      [920, 202000],
      [650, 152000],
      [330, 79000],
      [400, 94000],
      [530, 120000],
      [500, 102000],
      [260, 56000],
      [300, 64000],
    ],
  ],
  [
    "cookie-9",
    "Coklat Mente",
    [
      [400, 105000],
      [920, 220000],
      [650, 165000],
      [330, 85000],
      [400, 102000],
      [530, 130000],
      [500, 112000],
      [260, 61000],
      [300, 70000],
    ],
  ],
  [
    "cookie-10",
    "Almon Cookies",
    [
      [350, 78000],
      [800, 159000],
      [600, 127000],
      [300, 66000],
      [320, 71000],
      [450, 93000],
      [430, 78000],
      [230, 44000],
      [270, 51000],
    ],
  ],
  [
    "cookie-11",
    "Kapulaga Wijen",
    [
      [350, 78000],
      [800, 159000],
      [600, 127000],
      [300, 66000],
      [320, 71000],
      [450, 93000],
      [430, 78000],
      [230, 44000],
      [270, 51000],
    ],
  ],
  [
    "cookie-12",
    "Kastengel",
    [
      [500, 140000],
      [1100, 291000],
      [800, 220000],
      [400, 112000],
      [450, 126000],
      [580, 158000],
      [570, 143000],
      [320, 83000],
      [380, 98000],
    ],
  ],
  [
    "cookie-13",
    "Nastar",
    [
      [450, 169000],
      [980, 350000],
      [700, 260000],
      [330, 125000],
      [430, 159000],
      [520, 190000],
      [520, 178000],
      [280, 99000],
      [330, 116000],
    ],
  ],
  [
    "cookie-14",
    "Monde Chips",
    [
      [370, 124000],
      [800, 250000],
      null,
      [280, 95000],
      [340, 113000],
      [450, 145000],
      [430, 127000],
      [230, 71000],
      [260, 79000],
    ],
  ],
  [
    "cookie-15",
    "Dadu",
    [
      [400, 100000],
      [920, 211000],
      [650, 158000],
      [330, 82000],
      [400, 98000],
      [530, 125000],
      [500, 107000],
      [260, 59000],
      [300, 67000],
    ],
  ],
  [
    "cookie-16",
    "Salju",
    [
      [440, 85000],
      [800, 143000],
      [760, 138000],
      [380, 71000],
      null,
      null,
      [530, 83000],
      [300, 50000],
      [330, 54000],
    ],
  ],
  [
    "cookie-17",
    "Lidah Kucing Keju",
    [
      [250, 83000],
      [600, 177000],
      [450, 141000],
      null,
      null,
      [340, 104000],
      null,
      [180, 52000],
      [200, 57000],
    ],
  ],
  [
    "cookie-18",
    "Palm Cookies",
    [
      [420, 94000],
      [900, 185000],
      [650, 142000],
      [310, 70000],
      [400, 88000],
      [500, 106000],
      [500, 94000],
      [260, 52000],
      [310, 61000],
    ],
  ],
  [
    "cookie-20",
    "Kacang Karang",
    [
      [260, 112000],
      null,
      null,
      [220, 93000],
      null,
      [370, 148000],
      [360, 132000],
      [200, 77000],
      null,
    ],
  ],
  [
    "cookie-22",
    "Triple Choco Crunchy",
    [
      [360, 76000],
      [800, 195000],
      [550, 144000],
      [290, 77000],
      [360, 93000],
      [450, 113000],
      [430, 97000],
      [230, 55000],
      [270, 63000],
    ],
  ],
];
const packages: [string, number, string, number][] = [
  ["hexa", 2, "Kotak", 46000],
  ["hexa", 3, "Kayu", 106000],
  ["hexa", 3, "Tas pita hijau", 81000],
  ["hexa", 3, "Kotak", 56000],
  ["hexa", 4, "Kayu", 118000],
  ["hexa", 4, "Putar", 83000],
  ["hexa", 6, "Kayu", 156000],
  ["hexa", 6, "Keranjang EG", 81000],
  ["besar", 2, "Keranjang EG", 81000],
  ["besar", 2, "Tas anyam", 61000],
  ["besar", 3, "Box meja", 70000],
  ["besar", 4, "Box meja", 71000],
  ["sedang", 2, "Box meja", 69000],
  ["sedang", 3, "Box meja", 69000],
  ["sedang", 4, "Box meja", 72000],
  ["kecil", 2, "Box meja", 42000],
  ["kecil", 3, "Box meja", 50000],
  ["kecil", 4, "Box meja", 49000],
  ["kecil", 6, "Box meja", 60000],
  ["mika-besar", 2, "Box", 35000],
  ["mika-besar", 2, "Rotan", 45000],
  ["mika-besar", 3, "Box", 42000],
  ["mika-besar", 3, "EXL", 77000],
  ["mika-besar", 4, "Box", 49000],
  ["mika-besar", 4, "EXL", 89000],
  ["mika-kecil", 2, "Kotak", 36000],
  ["mika-kecil", 3, "Kotak", 43000],
  ["mika-kecil", 4, "Kotak", 44000],
  ["tabung", 2, "Tas", 12000],
  ["tabung", 3, "Box tutup", 49000],
  ["tabung", 3, "Tas goni", 79000],
  ["tabung", 3, "Dus", 16000],
  ["tabung", 4, "Kotak", 44000],
];
export const initialCatalog: Catalog = {
  version: "alma-2026-1",
  jars,
  cookies: rows.map(([id, name]) => ({ id, name })),
  variants: rows.flatMap(([cookieId, , values]) =>
    values.flatMap((pair, i) =>
      pair
        ? [
            {
              id: `${cookieId}-${jars[i].id}`,
              cookieId,
              jarId: jars[i].id,
              grams: pair[0],
              price: pair[1],
            },
          ]
        : [],
    ),
  ),
  parcels: packages.map(([jar, count, name, packagingPrice], i) => ({
    id: `parcel-${i + 1}`,
    name: `${name} · ${count} ${jars.find((j) => j.id === jar)!.name}`,
    jars: Array.from({ length: count }, () => jar),
    packagingPrice,
  })),
};
export type Selection = {
  mode: "jar" | "parcel";
  container: string;
  cookies: string[];
  quantity: number;
};
export const rupiah = (n: number) =>
  `Rp ${new Intl.NumberFormat("id-ID").format(n)}`;
export function quote(catalog: Catalog, selection: Selection) {
  if (
    !selection ||
    !["jar", "parcel"].includes(selection.mode) ||
    !Array.isArray(selection.cookies)
  )
    throw new Error("Pilihan tidak valid");
  if (
    !Number.isInteger(selection.quantity) ||
    selection.quantity < 1 ||
    selection.quantity > 99
  )
    throw new Error("Jumlah harus 1–99");
  const parcel =
    selection.mode === "parcel"
      ? catalog.parcels.find((p) => p.id === selection.container)
      : undefined;
  const jarIds =
    selection.mode === "jar" &&
    catalog.jars.some((j) => j.id === selection.container)
      ? [selection.container]
      : parcel?.jars;
  if (!jarIds || jarIds.length !== selection.cookies.length)
    throw new Error("Lengkapi semua toples");
  const slots = jarIds.map((jarId, i) => {
    const variant = catalog.variants.find(
      (v) => v.jarId === jarId && v.cookieId === selection.cookies[i],
    );
    const cookie = catalog.cookies.find((c) => c.id === selection.cookies[i]);
    const jar = catalog.jars.find((j) => j.id === jarId);
    if (!variant || !cookie || !jar)
      throw new Error("Pilihan tidak tersedia dalam katalog saat ini");
    return { ...variant, cookie: cookie.name, jar: jar.name };
  });
  const packaging = parcel?.packagingPrice ?? 0;
  const unitPrice = slots.reduce((sum, s) => sum + s.price, 0) + packaging;
  return {
    name: parcel?.name ?? slots[0].jar,
    slots,
    packaging,
    unitPrice,
    subtotal: unitPrice * selection.quantity,
  };
}
export function whatsappMessage(
  catalog: Catalog,
  selections: Selection[],
  customer = "",
  note = "",
) {
  if (!selections.length || selections.length > 20)
    throw new Error("Pilih 1–20 konfigurasi");
  const details = selections.map((s, i) => {
    const q = quote(catalog, s);
    return `${i + 1}. ${q.name} × ${s.quantity}\n${q.slots.map((v, j) => `   Toples ${j + 1}: ${v.cookie} / ${v.jar} / ${v.grams} g — ${rupiah(v.price)}`).join("\n")}\n   Kemasan parcel per paket: ${rupiah(q.packaging)}\n   Harga per ${s.mode === "parcel" ? "paket" : "toples"}: ${rupiah(q.unitPrice)}\n   Subtotal: ${rupiah(q.subtotal)}`;
  });
  return `Halo Alma, saya ingin menanyakan pilihan berikut.${customer.trim() ? `\nNama: ${customer.trim().slice(0, 100)}` : ""}\n\n${details.join("\n\n")}\n\nSubtotal produk: ${rupiah(selections.reduce((sum, s) => sum + quote(catalog, s).subtotal, 0))}\nOngkir dan total akhir: mohon dikonfirmasi admin.\n${note.trim() ? `Catatan: ${note.trim().slice(0, 500)}\n` : ""}Mohon konfirmasi ketersediaan, pengiriman, dan pembayaran. Ini permintaan rincian, bukan pesanan terkonfirmasi.`;
}
export function whatsappUrl(message: string) {
  return `https://wa.me/6285183170436?text=${encodeURIComponent(message)}`;
}
