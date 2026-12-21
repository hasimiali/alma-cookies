import { app, BrowserWindow, dialog, ipcMain, session } from 'electron';
import { backup, DatabaseSync } from 'node:sqlite';
import { mkdir, rename, rm, stat, writeFile } from 'node:fs/promises';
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
const browserPreferences = { sandbox: true, contextIsolation: true, nodeIntegration: false, devTools: !app.isPackaged };
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-');
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

async function printReceipt(id, pdf) {
  const sale = store.commands.cashier.receipt(id);
  let path;
  if (pdf) {
    const result = await dialog.showSaveDialog(window, { defaultPath: `alma-struk-${sale.id}.pdf`, filters: [{ name: 'PDF', extensions: ['pdf'] }] });
    if (result.canceled) return false;
    path = result.filePath;
  }
  const printWindow = new BrowserWindow({ show: false, webPreferences: browserPreferences });
  const detail = sale.lines.map(line => `<p>${line.subtotal / line.unitPrice} × ${escape(line.name)}<br>${line.slots.map(slot => escape(`${slot.cookie} · ${slot.grams} g`)).join('<br>')}${line.packaging ? `<br>Kemasan: ${rupiah(line.packaging)} per parcel` : ''}<br><b>${rupiah(line.subtotal)}</b></p>`).join('');
  const html = `<!doctype html><html lang="id"><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><style>body{font:12px monospace;width:48mm;max-width:100%;margin:0 auto;overflow-wrap:anywhere}h1{font-size:17px;text-align:center}p{margin:8px 0}hr{border:0;border-top:1px dashed}</style><h1>Alma Cookies</h1><p>Struk #${sale.id}<br>${escape(new Date(sale.created).toLocaleString('id-ID'))}</p>${sale.reversed ? '<b>DIKEMBALIKAN</b>' : ''}<hr>${detail}<hr><p>Total: ${rupiah(sale.total)}<br>Tunai: ${rupiah(sale.cash)}<br>Kembali: ${rupiah(sale.cash - sale.total)}</p><p>Terima kasih!</p></html>`;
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

async function createWindow() {
  // The renderer uses packaged local assets exclusively. No web requests are needed.
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => callback({ cancel: /^(https?|wss?):/i.test(details.url) }));
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  const userData = app.getPath('userData');
  const databasePath = join(userData, 'alma-v1.sqlite');
  backupPath = join(userData, 'backups');
  await mkdir(backupPath, { recursive: true });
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
        result = await printReceipt(input, action === 'pdf');
      } else if (typeof action === 'string' && action.startsWith('owner.')) {
        if (!owner) throw new Error('Buka akses pemilik terlebih dahulu.');
        const name = action.slice(6);
        if (name === 'preview') {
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
          const temporary = `${destination}.${stamp()}.tmp`;
          try {
            await backup(store.db, temporary);
            verifyBackup(temporary);
            await rename(temporary, destination);
          } finally {
            await rm(temporary, { force: true });
          }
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
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (window?.isMinimized()) window.restore(); window?.focus(); });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(createWindow).catch(error => { dialog.showErrorBox('Alma Cookies', error.message); app.quit(); });
}
