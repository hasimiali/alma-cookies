import { expect, test } from "@playwright/test";

test("admin has no public registration and protected API fails closed", async ({
  page,
  request,
}) => {
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { name: "Masuk admin" }),
  ).toBeVisible();
  await expect(
    page.getByText("Tidak ada pendaftaran publik.", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Simpan stok masuk" }),
  ).toHaveCount(0);
  const response = await request.get("/api/admin/inventory");
  expect([401, 503]).toContain(response.status());
  await page
    .getByLabel("Email", { exact: true })
    .fill("nobody@example.invalid");
  await page.getByLabel("Kata sandi").fill("not-a-real-password");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.getByRole("status")).not.toBeEmpty();
  await expect(
    page.getByRole("heading", { name: "Masuk admin" }),
  ).toBeVisible();
});

test("private admin can receive inventory and logout", async ({ page }) => {
  test.skip(
    !process.env.TEST_ADMIN_EMAIL || !process.env.TEST_ADMIN_PASSWORD,
    "Requires a privately provisioned admin in an isolated test database",
  );
  await page.goto("/admin");
  await page
    .getByLabel("Email", { exact: true })
    .fill(process.env.TEST_ADMIN_EMAIL!);
  await page.getByLabel("Kata sandi").fill(process.env.TEST_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Ringkasan", exact: true }),
  ).toBeVisible();
  await page.goto("/admin/bahan");
  const itemForm = page.locator("section").filter({
    has: page.getByRole("heading", { name: "Tambah barang", exact: true }),
  });
  const sku = `browser-${test.info().project.name}-${Date.now()}`;
  await itemForm.getByLabel("SKU", { exact: true }).fill(sku);
  await itemForm.getByLabel("Nama barang").fill(sku);
  await itemForm.getByRole("combobox", { name: "Satuan", exact: true }).click();
  await page.getByRole("option", { name: "g", exact: true }).click();
  await itemForm.getByRole("button", { name: "Tambah barang" }).click();
  await expect(page.getByRole("status")).toContainText("Data tersimpan");
  await page.goto("/admin/penerimaan");
  await page
    .getByRole("combobox", { name: "Jenis transaksi", exact: true })
    .click();
  await page.getByRole("option", { name: "Saldo awal", exact: true }).click();
  await page.getByRole("combobox", { name: "Barang", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Cari barang", exact: true })
    .fill(sku);
  await page.getByRole("option", { name: `${sku} (g)`, exact: true }).click();
  await page.getByLabel("Jumlah dalam satuan dasar").fill("250.125");
  await page.getByLabel("Total biaya batch (Rp)").fill("15000.50");
  await page.getByLabel("Batch", { exact: true }).fill(sku);
  await page.getByLabel("Tanggal masuk").fill("2026-11-01");
  await page
    .getByLabel("Referensi nota / hitung fisik")
    .fill("Browser test only");
  await page
    .getByRole("button", { name: "Periksa stok masuk", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Simpan stok masuk" })
    .click();
  await expect(
    page.getByRole("cell", { name: `${sku} / ${sku}`, exact: true }),
  ).toBeVisible();
  await page.goto("/admin/persediaan");
  await expect(
    page
      .locator(
        test.info().project.name === "mobile"
          ? ".admin-stock-cards article"
          : "tbody tr",
      )
      .filter({ hasText: sku }),
  ).toContainText("250.125 g");
  await page.goto("/admin/audit");
  await expect(
    page.getByText("STOCK_OPENING", { exact: true }).first(),
  ).toBeVisible();
  if (test.info().project.name === "mobile")
    await page.getByRole("button", { name: "Buka navigasi admin" }).click();
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Masuk admin" }),
  ).toBeVisible();
  expect((await page.request.get("/api/admin/inventory")).status()).toBe(401);
});
