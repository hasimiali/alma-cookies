import { app, BrowserWindow, dialog, ipcMain, session } from 'electron';
import { backup, DatabaseSync } from 'node:sqlite';
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { inspectWorkbook } from './workbook.mjs';
import { openStore } from './store.mjs';
import { rupiah } from '../../fe/src/lib/catalog.ts';

let window;
let store;
let preview;
let owner = false;
let busy = false;
let nextPinAttempt = 0;
let backupPath;
let preferencesPath;
let preferences = {};
let automaticBackup;
const browserPreferences = { sandbox: true, contextIsolation: true, nodeIntegration: false, devTools: !app.isPackaged };
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

async function printReceipt(id, pdf) {
  const sale = id === null ? null : store.commands.cashier.receipt(id);
  let path;
  if (pdf) {
    const result = await dialog.showSaveDialog(window, { defaultPath: `alma-struk-${sale.id}.pdf`, filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (result.canceled) return false;
    path = result.filePath;
  }
  const printWindow = new BrowserWindow({ show: false, webPreferences: browserPreferences });
  const width = !pdf && preferences.rollWidth === 80 ? 72 : 48;
  const detail = sale?.lines.map(line => `<p>${line.subtotal / line.unitPrice} × ${escape(line.name)}<br>${line.slots.map(slot => escape(`${slot.cookie} · ${slot.grams} g`)).join('<br>')}${line.packaging ? `<br>Kemasan: ${rupiah(line.packaging)} per parcel` : ''}<br><b>${rupiah(line.subtotal)}</b></p>`).join('');
  const content = sale ? `<p>Struk #${sale.id}<br>${escape(new Date(sale.created).toLocaleString('id-ID'))}</p>${sale.reversed ? '<b>DIKEMBALIKAN</b>' : ''}<hr>${detail}<hr><p>Total: ${rupiah(sale.total)}<br>Tunai: ${rupiah(sale.cash)}<br>Kembali: ${rupiah(sale.cash - sale.total)}</p><p>Terima kasih!</p>` : `<p>UJI PRINTER · ${preferences.rollWidth === 80 ? 80 : 58} mm</p><hr><p>Pastikan garis dan teks tercetak utuh.</p><p>Contoh: ${rupiah(97500)}</p><hr><p>Bukan transaksi.</p>`;
  const html = `<!doctype html><html lang="id"><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><style>body{font:12px monospace;width:${width}mm;max-width:100%;margin:0 auto;overflow-wrap:anywhere}h1{font-size:17px;text-align:center}p{margin:8px 0}hr{border:0;border-top:1px dashed}</style><h1>Alma Cookies</h1>${content}</html>`;
  try {
    await printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
    if (pdf) {
      const buffer = await printWindow.webContents.printToPDF({ pageSize: 'A5', printBackground: true });
      await writeFile(path, buffer);
    } else {
      await new Promise((resolve, reject) => printWindow.webContents.print({ silent: false, margins: { marginType: 'none' } }, (ok, reason) => ok ? resolve() : reject(new Error(reason || 'Pencetakan gagal.'))));
    }
    return true;
  } finally {
    printWindow.destroy();
  }
}

function verifyBackup(path) {
  const copy = new DatabaseSync(path, { readOnly: true });
  try {
    if (copy.prepare('PRAGMA application_id').get().application_id !== 1095519553 || copy.prepare('PRAGMA user_version').get().user_version !== 1 || copy.prepare('PRAGMA quick_check').get().quick_check !== 'ok') throw new Error('Cadangan Alma tidak valid.');
    for (const table of ['settings', 'lots', 'events', 'shifts', 'sales']) copy.prepare(`SELECT * FROM ${table} LIMIT 0`).all();
  } finally {
    copy.close();
  }
}

async function savePreferences(changes) {
  const next = { ...preferences, ...changes };
  const temporary = `${preferencesPath}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(next));
    await rename(temporary, preferencesPath);
    preferences = next;
  } finally {
    await rm(temporary, { force: true });
  }
}

async function writeBackup(destination) {
  const temporary = `${destination}.${stamp()}.tmp`;
  try {
    await backup(store.db, temporary);
    verifyBackup(temporary);
    await rename(temporary, destination);
  } finally {
    await rm(temporary, { force: true });
  }
}

async function backUpAutomatically() {
  const { backupFolder, lastAutomatic } = preferences;
  if (!backupFolder || (lastAutomatic && Date.now() - Date.parse(lastAutomatic.date) < 24 * 60 * 60 * 1000)) return;
  const destination = join(backupFolder, `alma-auto-${stamp()}.sqlite`);
  try {
    await writeBackup(destination);
  } catch {
    await savePreferences({ backupWarning: 'Cadangan otomatis gagal. Sambungkan media cadangan dan pastikan folder dapat ditulis.' });
    return;
  }
  const lastBackup = { date: new Date().toISOString(), destination };
  await savePreferences({ lastBackup, lastAutomatic: lastBackup, backupWarning: null });
}

function scheduleBackup() {
  if (busy || automaticBackup || !preferences.backupFolder) return;
  automaticBackup = backUpAutomatically().catch(error => {
    preferences = { ...preferences, backupWarning: 'Status cadangan otomatis tidak dapat disimpan. Periksa penyimpanan PC.' };
    console.error(error.message);
  }).finally(() => { automaticBackup = null; });
}

async function createWindow() {
  // The renderer uses packaged local assets exclusively. No web requests are needed.
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => callback({ cancel: /^(https?|wss?):/i.test(details.url) }));
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  const userData = app.getPath('userData');
  const databasePath = join(userData, 'alma-v1.sqlite');
  backupPath = join(userData, 'backups');
  preferencesPath = join(userData, 'desktop-preferences.json');
  await mkdir(backupPath, { recursive: true });
  try { preferences = JSON.parse(await readFile(preferencesPath, 'utf8')) ?? {}; } catch (error) {
    if (error.code !== 'ENOENT') console.error(error.message);
  }
  store = openStore(databasePath);
  window = new BrowserWindow({ width: 1280, height: 840, minWidth: 840, minHeight: 630, backgroundColor: '#f5f0e7', autoHideMenuBar: true, webPreferences: { ...browserPreferences, preload: join(__dirname, 'preload.cjs') } });
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', event => event.preventDefault());
  const startUrl = pathToFileURL(join(__dirname, 'index.html')).href;
  ipcMain.handle('alma:command', async (event, action, input) => {
    if (event.sender !== window.webContents || event.senderFrame !== window.webContents.mainFrame || event.senderFrame.url !== startUrl) return { error: 'Permintaan tidak diizinkan.' };
    if (busy) return { error: 'Tunggu proses sebelumnya selesai.' };
    busy = true;
    try {
      await automaticBackup;
      let result;
      if (action === 'unlock') {
        if (Date.now() < nextPinAttempt) throw new Error('Tunggu sebentar lalu coba lagi.');
        nextPinAttempt = Date.now() + 2000;
        store.authenticate(input);
        nextPinAttempt = 0;
        owner = true;
      } else if (action === 'lock') {
        owner = false;
        preview = undefined;
      } else if (action === 'print' || action === 'pdf') {
        if (!Number.isSafeInteger(input) || input < 1) throw new Error('Nomor struk tidak valid.');
        try { result = await printReceipt(input, action === 'pdf'); } catch (error) {
          const message = action === 'print' ? 'Gagal mencetak struk.' : 'Gagal menyimpan PDF.';
          throw new Error(`${message} Transaksi tetap tersimpan. Coba lagi dari Riwayat Struk. ${error.message}`);
        }
      } else if (typeof action === 'string' && action.startsWith('owner.')) {
        if (!owner) throw new Error('Buka akses pemilik terlebih dahulu.');
        const name = action.slice(6);
        if (name === 'state') {
          result = { ...store.commands.owner.state(), preferences };
        } else if (name === 'printerSettings') {
          if (![58, 80].includes(input)) throw new Error('Pilih lebar kertas 58 atau 80 mm.');
          await savePreferences({ rollWidth: input });
        } else if (name === 'testPrinter') {
          result = await printReceipt(null, false);
        } else if (name === 'backupFolder') {
          const choice = await dialog.showOpenDialog(window, { defaultPath: preferences.backupFolder ?? backupPath, properties: ['openDirectory'] });
          if (choice.canceled) return { result: false };
          await savePreferences({ backupFolder: resolve(choice.filePaths[0]), lastAutomatic: null, backupWarning: null });
          await backUpAutomatically();
        } else if (name === 'stopAutomaticBackup') {
          await savePreferences({ backupFolder: null, lastAutomatic: null, backupWarning: null });
        } else if (name === 'retryAutomaticBackup') {
          if (!preferences.backupFolder) throw new Error('Pilih folder cadangan otomatis terlebih dahulu.');
          await savePreferences({ lastAutomatic: null });
          await backUpAutomatically();
        } else if (name === 'preview') {
          preview = undefined;
          const choice = await dialog.showOpenDialog(window, { properties: ['openFile'], filters: [{ name: 'Excel workbook', extensions: ['xlsx'] }] });
          if (!choice.canceled) {
            const file = choice.filePaths[0];
            if ((await stat(file)).size > 15 * 1024 * 1024) throw new Error('Ukuran workbook maksimal 15 MB.');
            preview = await inspectWorkbook(file);
          }
          result = preview;
        } else if (name === 'importWorkbook') {
          if (!preview) throw new Error('Pratinjau workbook terlebih dahulu.');
          store.commands.owner.importWorkbook(preview);
          preview = undefined;
        } else if (name === 'backup') {
          const choice = await dialog.showSaveDialog(window, { defaultPath: join(backupPath, `alma-${stamp()}.sqlite`), filters: [{ name: 'Cadangan Alma', extensions: ['sqlite'] }] });
          if (choice.canceled) return { result: false };
          const destination = resolve(choice.filePath);
          if (destination.toLowerCase() === databasePath.toLowerCase()) throw new Error('Pilih lokasi selain database aktif.');
          await writeBackup(destination);
          await savePreferences({ lastBackup: { date: new Date().toISOString(), destination } });
          result = destination;
        } else if (name === 'restore') {
          const choice = await dialog.showOpenDialog(window, { defaultPath: backupPath, properties: ['openFile'], filters: [{ name: 'Cadangan Alma', extensions: ['sqlite'] }] });
          if (choice.canceled) return { result: false };
          const confirmation = await dialog.showMessageBox(window, { type: 'warning', buttons: ['Batal', 'Pulihkan'], defaultId: 0, cancelId: 0, message: 'Pulihkan database dari cadangan?', detail: 'Data aktif akan diganti. Salinan sebelum pemulihan disimpan otomatis.' });
          if (confirmation.response !== 1) return { result: false };
          const source = choice.filePaths[0];
          verifyBackup(source);
          const staged = `${databasePath}.restore`;
          const previous = join(backupPath, `sebelum-pemulihan-${stamp()}.sqlite`);
          const original = new DatabaseSync(source, { readOnly: true });
          try {
            await rm(staged, { force: true });
            await backup(original, staged);
            verifyBackup(staged);
            await backup(store.db, previous);
            store.db.close();
            try { await rename(staged, databasePath); } finally { store = openStore(databasePath); }
          } finally {
            original.close();
            await rm(staged, { force: true });
          }
          owner = false;
          preview = undefined;
          result = true;
        } else if (Object.hasOwn(store.commands.owner, name)) {
          result = store.commands.owner[name](input);
        } else throw new Error('Perintah tidak dikenal.');
      } else if (typeof action === 'string' && action.startsWith('cashier.') && Object.hasOwn(store.commands.cashier, action.slice(8))) {
        result = store.commands.cashier[action.slice(8)](input);
      } else throw new Error('Perintah tidak dikenal.');
      return { result };
    } catch (error) {
      return { error: error.message };
    } finally {
      busy = false;
    }
  });
  window.webContents.on('did-start-loading', () => { owner = false; preview = undefined; });
  await window.loadFile(join(__dirname, 'index.html'));
  scheduleBackup();
  const backupTimer = setInterval(scheduleBackup, 60 * 60 * 1000);
  window.once('closed', () => clearInterval(backupTimer));
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (window?.isMinimized()) window.restore(); window?.focus(); });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(createWindow).catch(error => { dialog.showErrorBox('Alma Cookies', error.message); app.quit(); });
}
