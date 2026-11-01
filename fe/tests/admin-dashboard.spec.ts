import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/admin/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const unit = { id: "unit-g", code: "g", name: "Gram" };
    const items = [
      {
        id: "one",
        name: "Bahan uji",
        sku: "TEST-1",
        kind: "MATERIAL",
        unit,
        quantity: "125.5",
        incomingCost: "25000.50",
      },
      {
        id: "two",
        name: "Kemasan uji",
        sku: "TEST-2",
        kind: "PACKAGING",
        unit: { id: "pcs", code: "pcs", name: "Buah" },
        quantity: "0",
        incomingCost: "0",
      },
    ];
    const payload = path.includes("/lists/")
      ? { items: [], total: 0, page: 1, pages: 1 }
      : path.endsWith("/me")
        ? { email: "test@example.invalid" }
        : path.endsWith("/inventory")
          ? {
              units: [unit],
              suppliers: [{ id: "supplier", name: "Supplier uji" }],
              items,
              entries: [],
            }
          : path.endsWith("/audit")
            ? []
            : path.endsWith("/dashboard")
              ? { expiringCount: 0, expiredCount: 0, expiring: [] }
              : { ok: true };
    await route.fulfill({ json: payload });
  });
});

test("dashboard summary, route navigation, search and mobile drawer", async ({
  page,
  isMobile,
}) => {
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "Ringkasan", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator(".admin-stat").filter({ hasText: "Barang tanpa stok" }),
  ).toContainText("1");
  await expect(
    page.getByText("Belum ada penerimaan", { exact: true }),
  ).toBeVisible();
  if (isMobile) {
    const trigger = page.getByRole("button", { name: "Buka navigasi admin" });
    await trigger.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await trigger.click();
  }
  await page.getByRole("link", { name: "Persediaan", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/persediaan$/);
  await page.getByLabel("Cari barang").fill("does-not-exist");
  await expect(
    page.getByText("Tidak ada barang yang cocok", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Cari barang").fill("");
  await page.getByRole("combobox", { name: "Tampilkan", exact: true }).click();
  await page.getByRole("option", { name: "Saldo nol", exact: true }).click();
  await expect(page.locator(".admin-filters").first()).toContainText(
    "1 barang",
  );
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Persediaan", exact: true }),
  ).toBeVisible();
  await page.goto("/admin/penerimaan?jenis=OPENING");
  await expect(
    page.getByRole("combobox", { name: "Jenis transaksi", exact: true }),
  ).toContainText("Saldo awal");
  await expect(
    page.getByRole("combobox", { name: "Supplier", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("combobox", { name: "Barang", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Cari barang", exact: true })
    .fill("TEST-1");
  await page
    .getByRole("option", { name: "Bahan uji (g)", exact: true })
    .click();
  await page.getByLabel("Jumlah dalam satuan dasar").fill("100");
  await page.getByLabel("Total biaya batch (Rp)").fill("25000.50");
  await page.getByLabel("Batch", { exact: true }).fill("TEST-BATCH");
  await page.getByLabel("Tanggal masuk").fill("2026-11-01");
  await page.getByLabel("Referensi nota / hitung fisik").fill("Test reference");
  await page
    .getByRole("button", { name: "Periksa stok masuk", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Rp 25.000,50");
  await dialog.getByRole("button", { name: "Kembali edit" }).click();
  await expect(page.getByLabel("Batch", { exact: true })).toHaveValue(
    "TEST-BATCH",
  );
  await page
    .getByRole("button", { name: "Periksa stok masuk", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Simpan stok masuk" })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText("Data tersimpan");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("expired session clears private content", async ({ page }) => {
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "Ringkasan", exact: true }),
  ).toBeVisible();
  await page.route("**/api/admin/inventory", (route) =>
    route.fulfill({ status: 401, json: { message: "Unauthorized" } }),
  );
  await page.getByRole("button", { name: "Muat ulang" }).click();
  await expect(
    page.getByRole("heading", { name: "Masuk admin" }),
  ).toBeVisible();
  await expect(page.locator(".admin-stats")).toHaveCount(0);
});

test("custom dropdowns support keyboard, supplier search, required fields and form reset", async ({
  page,
}) => {
  await page.goto("/admin/penerimaan");
  const transaction = page.getByRole("combobox", {
    name: "Jenis transaksi",
    exact: true,
  });
  await expect(transaction).toContainText("Penerimaan pembelian");
  await transaction.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(transaction).toBeFocused();
  const supplier = page.getByRole("combobox", {
    name: "Supplier",
    exact: true,
  });
  await supplier.click();
  await page
    .getByRole("combobox", { name: "Cari supplier", exact: true })
    .fill("missing");
  await expect(page.getByText("Tidak ada pilihan yang cocok.")).toBeVisible();
  await page
    .getByRole("combobox", { name: "Cari supplier", exact: true })
    .fill("Supplier uji");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(supplier).toContainText("Supplier uji");
  await page.getByRole("combobox", { name: "Barang", exact: true }).click();
  await page
    .getByRole("option", { name: "Bahan uji (g)", exact: true })
    .click();
  await page.getByLabel("Jumlah dalam satuan dasar").fill("10");
  await page.getByLabel("Total biaya batch (Rp)").fill("15000");
  await page.getByLabel("Batch", { exact: true }).fill("TEST");
  await page.getByLabel("Tanggal masuk").fill("2026-11-01");
  await page.getByLabel("Referensi nota / hitung fisik").fill("Test only");
  await page
    .getByRole("button", { name: "Periksa stok masuk", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Supplier uji");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Simpan stok masuk" })
    .click();
  await expect(supplier).toContainText("Pilih supplier");
  await expect(
    page.getByRole("combobox", { name: "Barang", exact: true }),
  ).toContainText("Pilih barang");
  expect(await page.locator('input[name="supplierId"]').inputValue()).toBe("");
  await page.getByLabel("Jumlah dalam satuan dasar").fill("10");
  await page.getByLabel("Total biaya batch (Rp)").fill("15000");
  await page.getByLabel("Batch", { exact: true }).fill("TEST");
  await page.getByLabel("Tanggal masuk").fill("2026-11-01");
  await page.getByLabel("Referensi nota / hitung fisik").fill("Test only");
  await page
    .getByRole("button", { name: "Periksa stok masuk", exact: true })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Periksa stok masuk", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("combobox", { name: "Cari barang", exact: true }),
  ).toBeVisible();
  // Native select elements, if any, are Radix's invisible form bridge only.
  for (const select of await page.locator("select").all()) {
    await expect(select).toHaveAttribute("aria-hidden", "true");
    await expect(select).toHaveAttribute("tabindex", "-1");
  }
});
