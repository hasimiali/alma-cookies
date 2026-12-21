import ExcelJS from 'exceljs';
import { initialCatalog } from '../../fe/src/lib/catalog.ts';

const normalize = value => String(value ?? '').trim().replace(/\s+/g, ' ').toUpperCase();
const amount = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const grams = value => amount(value) > 0 ? Math.round(value * 1000) : null;
const jarCodes = ['HEXA', 'BESAR', 'SEDANG', 'KECIL', 'KBP', 'LANGSING', 'BB', 'BK', 'T'];
const nettoAliases = { 'ALMON COOKIES': 'ALMOND COOKIES', 'KAPULAGA WIJEN': 'WIJEN', 'TRIPLE CHOCO CRUNCHY': 'TRIPLE CHOCO', 'LIDAH KUCING KEJU': 'LIDAH KUCING', 'PALM COOKIES': 'PALM', 'MONDE CHIPS': 'MONDE CHIP', 'KACANG KARANG': 'KC KARANG', 'COKLAT KACANG': 'COKLAT KEJU', 'COKLAT MENTE': 'COKLAT KEJU' };
const recipeNames = ['CADBURY', 'coklat', 'KUNING', 'keju', 'WIJEN', 'salju', 'NASTAR', 'DADU', 'LIDAH KUCING', 'monde chip', 'PALM', 'nutella', 'WAFER', 'KCG KARANG', 'BLINJO', 'semprit'];
const recipeCookies = { KUNING: 'ALMON COOKIES', keju: 'KASTENGEL', WIJEN: 'KAPULAGA WIJEN', salju: 'SALJU', NASTAR: 'NASTAR', DADU: 'DADU', 'LIDAH KUCING': 'LIDAH KUCING KEJU', 'monde chip': 'MONDE CHIPS', PALM: 'PALM COOKIES', 'KCG KARANG': 'KACANG KARANG' };
const raw = cell => cell.formula ? cell.result : cell.value;
const text = cell => typeof raw(cell) === 'string' ? raw(cell).trim() : '';

export async function inspectWorkbook(file) {
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(file);
  const issues = [];
  const flag = (sheet, cell, message) => issues.push({ sheet: sheet.name, cell, message });
  const getSheet = name => {
    const sheet = book.getWorksheet(name);
    if (!sheet) throw new Error(`Sheet wajib tidak ditemukan: ${name}`);
    return sheet;
  };
  for (const sheet of book.worksheets) {
    sheet.eachRow(row => row.eachCell(cell => {
      if (raw(cell)?.error) flag(sheet, cell.address, raw(cell).error);
    }));
  }
  const fixed = getSheet('HARGA (FIX)');
  const trial = getSheet('HARGA (TRY)');
  const netto = getSheet('NETTO');
  const packaging = getSheet('KEMASAN PARCEL');
  const materials = getSheet('bahan');
  const catalog = { ...initialCatalog, variants: [], parcels: [] };
  const cookieFor = name => catalog.cookies.find(cookie => normalize(cookie.name) === normalize(name))?.id ?? '';
  const weights = new Map();
  let cookieName;
  netto.getRow(31).eachCell((cell, col) => {
    cookieName = text(netto.getCell(30, col)) || cookieName;
    weights.set(`${normalize(cookieName)}:${normalize(text(cell))}`, grams(raw(netto.getCell(32, col))));
  });
  const trialRows = new Map();
  trial.eachRow(row => trialRows.set(normalize(text(row.getCell(1))), row.number));
  const reference = new Map(initialCatalog.variants.map(variant => [variant.id, variant]));
  fixed.eachRow((row, index) => {
    if (index < 7) return;
    const name = normalize(text(row.getCell(1)));
    if (!name) return;
    const cookieId = cookieFor(name);
    if (amount(raw(row.getCell(2))) > 0) flag(fixed, `B${index}`, 'Harga 1 kg adalah acuan; belum tersedia sebagai SKU kasir.');
    for (const [i, jar] of catalog.jars.entries()) {
      const priceCell = row.getCell(i + 3);
      if (raw(priceCell) == null) continue;
      const price = raw(priceCell);
      const id = `${cookieId}-${jar.id}`;
      const trialRow = trialRows.get(name);
      const trialWeight = trialRow ? grams(raw(trial.getCell(trialRow, 3 + i * 3))) : null;
      const target = weights.get(`${nettoAliases[name] ?? name}:${jarCodes[i]}`);
      if (!reference.has(id) || !Number.isSafeInteger(price) || price <= 0 || !trialWeight || (target != null && trialWeight !== target) || (target == null && trialWeight !== reference.get(id).grams)) {
        flag(fixed, priceCell.address, 'Harga/netto tidak lolos verifikasi katalog; tidak diimpor.');
        continue;
      }
      catalog.variants.push({ id, cookieId, jarId: jar.id, grams: trialWeight, price });
    }
  });
  const parcelColumns = [[2, 'hexa'], [4, 'besar'], [6, 'sedang'], [8, 'kecil'], [12, 'mika-besar'], [14, 'mika-kecil'], [16, 'tabung']];
  for (const [col, jarId] of parcelColumns) {
    let count = 2; // The glass 2-jar label is printed on the second row of its group.
    for (let row = 5; row <= 13; row++) {
      const countCell = raw(packaging.getCell(row, col < 10 ? 1 : 11));
      if (Number.isInteger(countCell)) count = countCell;
      const label = text(packaging.getCell(row, col));
      if (!label) continue;
      const priceCell = packaging.getCell(row, col + 1);
      const packagingPrice = raw(priceCell);
      const match = initialCatalog.parcels.find(parcel => parcel.jars[0] === jarId && parcel.jars.length === count && normalize(parcel.name.split(' · ')[0]) === normalize(label));
      if (!match || !Number.isSafeInteger(packagingPrice) || packagingPrice <= 0) {
        flag(packaging, priceCell.address, 'Kemasan atau harga tidak valid; tidak diimpor.');
        continue;
      }
      catalog.parcels.push({ ...match, packagingPrice });
    }
  }
  if (!catalog.variants.length || !catalog.parcels.length) throw new Error('Tidak ada katalog valid yang dapat diimpor.');

  const supplies = [];
  materials.eachRow((row, index) => {
    if (index < 3 || !text(row.getCell(1))) return;
    const name = text(row.getCell(1));
    const cost = raw(row.getCell(2));
    if (!Number.isSafeInteger(cost) || cost <= 0) {
      flag(materials, `B${index}`, 'Harga acuan kosong atau tidak valid.');
      return;
    }
    const unit = /\b1\s*kg\b/i.test(name) ? 'kg' : /\b1\s*btr\b/i.test(name) ? 'butir' : '';
    supplies.push({ id: `bahan-${index}`, name, unit, cost });
  });
  const recipes = [];
  for (const name of recipeNames) {
    const sheet = book.getWorksheet(name);
    if (!sheet) continue;
    const lines = [];
    const notes = [];
    let yieldGrams = null;
    let cachedCost = null;
    for (let row = 2; row <= sheet.rowCount; row++) {
      const qty = amount(raw(sheet.getCell(row, 1)));
      const label = text(sheet.getCell(row, 2));
      const costCell = sheet.getCell(row, 3);
      const cached = amount(raw(costCell));
      if (normalize(label).startsWith('MODAL')) {
        const previous = row - 1;
        yieldGrams = grams(raw(sheet.getCell(previous, 5)));
        cachedCost = cached;
        break;
      }
      const note = [5, 6, 7].map(column => text(sheet.getCell(row, column))).filter(Boolean).join(' ');
      if (note) notes.push(`${row}: ${note}`);
      if (!label || normalize(label) === 'BAHAN' || qty === 0) continue;
      const match = (costCell.formula ?? '').replaceAll('$', '').match(new RegExp(`^(?:A${row}\\*bahan!B(\\d+)|bahan!B(\\d+)\\*A${row})$`, 'i'));
      const materialId = match ? `bahan-${match[1] ?? match[2]}` : '';
      const supply = supplies.find(item => item.id === materialId);
      if (!supply || qty == null || qty < 0) flag(sheet, costCell.address, 'Baris resep perlu pemetaan bahan atau koreksi kuantitas.');
      const overhead = ['GAS', 'PEKERJA', 'LAIN2'].includes(normalize(label));
      const roundedQty = qty == null ? null : Math.round(qty * 1000) / 1000;
      if (qty != null && Math.abs(qty - roundedQty) > 1e-9) flag(sheet, `A${row}`, `Konfirmasi kuantitas ${qty}; draft dibulatkan menjadi ${roundedQty}.`);
      lines.push({ label, qty: roundedQty, itemId: supply?.id ?? '', overhead, source: costCell.address });
    }
    if (!yieldGrams) flag(sheet, 'E', 'Hasil produksi perlu dikonfirmasi.');
    if (lines.length) recipes.push({ id: `resep-${sheet.id}`, name, cookieId: cookieFor(recipeCookies[name]), yieldGrams, cachedCost, lines, notes });
  }
  return { catalog, supplies, recipes, issues, sheets: book.worksheets.length };
}
