import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { _electron as electron } from 'playwright';

test('packaged Windows app imports, sells, prints PDF and restores offline', { timeout: 60000 }, async () => {
  const temp = await mkdtemp(join(tmpdir(), 'alma-smoke-'));
  const executablePath = resolve('dist/installer/win-unpacked/Alma Cookies.exe');
  const workbook = resolve('../alma cookies 2026 FINAL new.xlsx');
  const pdf = join(temp, 'receipt.pdf');
  const backup = join(temp, 'backup.sqlite');
  let app;
  try {
    app = await electron.launch({ executablePath, args: [`--user-data-dir=${temp}`] });
    const page = await app.firstWindow();
    page.setDefaultTimeout(8000);
    const click = name => page.getByRole('button', { name, exact: true }).click();
    const visible = text => page.getByText(text).waitFor();
    const open = file => app.evaluate(({ dialog }, path) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] });
    }, file);
    const save = file => app.evaluate(({ dialog }, path) => {
      dialog.showSaveDialog = async () => ({ canceled: false, filePath: path });
    }, file);
    await page.getByRole('heading', { name: 'Kasir', exact: true }).waitFor();
    await page.context().setOffline(true);
    await click('Pemilik');
    await page.locator('input[name=pin]').fill('123456');
    await click('Simpan PIN dan masuk');
    await open(workbook);
    await click('Pilih workbook .xlsx');
    await visible(/116 SKU toples/);
    await click('Setujui impor awal');
    await visible(/Impor awal disetujui/);
    await click('Stok');
    await page.getByLabel('Barang', { exact: true }).selectOption('jual:cookie-7-hexa');
    await page.getByLabel('Jumlah pcs').fill('2');
    await page.getByLabel('Total biaya lot (Rp)').fill('100000');
    await page.getByLabel('Referensi / alasan').fill('Stok awal uji');
    await click('Simpan stok masuk');
    await visible('Stok masuk disimpan.');
    await click('Kasir');
    await click('Buka kas');
    await visible('Kas dibuka.');
    await page.getByLabel('Ukuran toples').selectOption('hexa');
    await page.getByLabel('Isi toples 1').selectOption('cookie-7');
    await click('Tambah ke keranjang');
    await page.getByLabel('Uang diterima (Rp)').fill('100000');
    await click('Selesaikan pembayaran tunai');
    await visible('Pembayaran disimpan.');
    await save(pdf);
    await click('Simpan PDF');
    await visible('PDF disimpan.');
    assert.equal((await readFile(pdf)).subarray(0, 5).toString(), '%PDF-');
    await click('Pemilik');
    await page.getByRole('heading', { name: 'Buka akses pemilik' }).waitFor();
    await page.locator('input[name=pin]').fill('123456');
    await click('Masuk');
    await click('Cadangan');
    await save(backup);
    await click('Buat cadangan');
    await visible('Cadangan disimpan.');
    await open(backup);
    await app.evaluate(({ dialog }) => { dialog.showMessageBox = async () => ({ response: 1 }); });
    await click('Pulihkan cadangan');
    await visible(/Cadangan dipulihkan/);
    await click('Pilih struk');
    await page.getByRole('button', { name: 'Simpan PDF' }).waitFor();
  } finally {
    if (app) await app.close();
    await rm(temp, { recursive: true, force: true });
  }
});
