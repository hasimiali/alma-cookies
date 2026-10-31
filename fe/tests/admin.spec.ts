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
    page.getByRole("heading", { name: "Persediaan Alma" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Master", exact: true }).click();
  const itemForm = page
    .locator("article")
    .filter({ has: page.getByRole("heading", { name: "Bahan / kemasan" }) });
  const sku = `browser-${test.info().project.name}-${Date.now()}`;
  await itemForm.getByLabel("SKU", { exact: true }).fill(sku);
  await itemForm.getByLabel("Nama barang").fill(sku);
  await itemForm
    .getByRole("combobox", { name: "Satuan", exact: true })
    .selectOption({ label: "g" });
  await itemForm.getByRole("button", { name: "Tambah barang" }).click();
  await expect(page.getByRole("status")).toContainText("Data tersimpan");
  await page.getByRole("button", { name: "Penerimaan", exact: true }).click();
  await page.getByLabel("Jenis transaksi").selectOption("OPENING");
  await page
    .getByRole("combobox", { name: "Barang", exact: true })
    .selectOption({ label: `${sku} (g)` });
  await page.getByLabel("Jumlah dalam satuan dasar").fill("250.125");
  await page.getByLabel("Total biaya batch (Rp)").fill("15000.50");
  await page.getByLabel("Batch", { exact: true }).fill(sku);
  await page.getByLabel("Tanggal masuk").fill("2026-11-01");
  await page
    .getByLabel("Referensi nota / hitung fisik")
    .fill("Browser test only");
  await page.getByRole("button", { name: "Simpan stok masuk" }).click();
  await expect(
    page.getByRole("cell", { name: `${sku} / ${sku}`, exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Stok", exact: true }).click();
  await expect(page.getByRole("row").filter({ hasText: sku })).toContainText(
    "250.125 g",
  );
  await page.getByRole("button", { name: "Audit", exact: true }).click();
  await expect(
    page.getByText("STOCK_OPENING", { exact: true }).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Masuk admin" }),
  ).toBeVisible();
  expect((await page.request.get("/api/admin/inventory")).status()).toBe(401);
});
