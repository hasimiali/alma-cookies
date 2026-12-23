# Alma Cookies desktop

The Windows app uses one PC, one local SQLite database, and no connection to the storefront or VPS. The packaged app includes its own runtime. Excel, Node.js and PostgreSQL are not needed to run the installer or app.

## Install and set up

Build on Windows with Node.js 22.13+:

```powershell
cd desktop
npm ci
npm test
npm run package:win
```

The per-user installer is `desktop/dist/installer/Alma Cookies Setup 0.3.0.exe`. It is unsigned; Windows may show a publisher warning. Updating from 0.1.0 or 0.2.0 keeps the existing app data directory and database. For development, `npm run build` followed by `npm start` launches the app directly.

With the private workbook present at the repository root, run `npm run test:desktop` after packaging. This launches the unpacked Windows executable in an isolated profile and checks import, checkout, PDF and database recovery with the renderer offline.

1. Open **Pemilik** and create a PIN. The dashboard shows today's sales, transaction count, shift status and categories of items with expired stock. Returning to **Kasir** or **Riwayat Struk** locks owner access. Prefer a dedicated Windows login; the PIN controls the app views and does not protect the database from someone with access to that Windows account or its files.
2. In **Impor Excel**, select the private `alma cookies 2026 FINAL new.xlsx`. Review prices, weights, and sheet/cell validation notes, then approve the initial import from the preview summary. The file is read locally and excluded from the installer and Git history. The importer is specific to the Alma 2026 workbook layout. Use **Harga** and **Resep & HPP** for later changes; the initial import cannot be applied twice.
3. Confirm ingredient price units and map recipe drafts to the appropriate finished cookie. Review workbook notes before approving: accessory ingredients described only in notes are not automatically added as measured quantities. Only approved recipes can be used in production. The 1 kg reference prices and rejected SKU combinations are not sold by the cashier.
4. Enter counted stock or purchases in **Stok**. For ready-to-sell opening stock, select **Siap jual**; for parcel packaging, select the exact parcel format. Set actual lot cost and expiry when applicable. No stock is inferred from Excel.
5. In **Kasir**, open a shift with the starting cash. Search ready-to-sell jars or build a parcel, adjust quantities in the cart, and enter cash received or use **Uang pas**. Stock shortages are shown before payment. Print or save a PDF from the saved receipt; **Riwayat Struk** can find receipts by number or local transaction date for reprinting. A failed print does not undo the sale.
6. In **Pemilik → Laporan**, enter counted drawer cash to close the shift. Full cash refunds require an open shift, the original receipt number and a reason. Only choose restock if the entire purchase is fit to resell.
7. In **Pemilik → Printer**, save the 58 mm or 80 mm receipt layout. Set the matching paper size in the Windows printer driver, then use **Cetak struk uji** to verify the output on the actual printer. Thermal printing uses the Windows print dialog; PDF uses an A5 page.

## Data and costing

- On this workbook the preview imports 116 jar variants, 33 parcel formats, 44 cost references and 16 draft recipes. The preview flags cached Excel errors and unsupported entries. It does not execute Excel formulas; known recipe references are converted to material links and HPP is recalculated from approved inputs.
- Estimated HPP uses current ingredient reference prices, recipe yield and an owner-entered estimate for jar packaging. Actual production uses nonexpired lots in FIFO entry order plus actual overhead; packing adds the consumed empty jar cost. Parcel checkout adds one outer packaging selling price and consumes one physical package per parcel.
- Checkout records the sale, price and cost snapshots, cash and stock allocations in one transaction. Reusing a checkout request returns the original receipt. Reprinting does not resell anything. The daily report is a cash-sales and gross-margin report, without tax, shipping, partial refunds or full accounting. No stock reservation or website-order import is included.
- The database is `alma-v1.sqlite` in Electron’s per-user app data directory. In **Cadangan**, choose a folder on a separate drive for automatic backups. Alma makes a verified copy immediately, then checks at startup and hourly while open and creates a new copy when at least 24 hours have passed. If the drive is unavailable, reconnect it and use **Cadangkan sekarang**. You can also save a manual backup. Copies are not deleted automatically.
- Restore replaces the current database after confirmation and keeps a pre-restore copy in the app data `backups` folder. Backups contain the owner PIN verifier, recipes, costs and sales; keep them private. Printer and automatic-backup settings belong to the PC and are set again after moving to a new PC. Reinstalling the app does not restore an old database.
