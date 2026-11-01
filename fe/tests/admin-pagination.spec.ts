import { expect, test } from "@playwright/test";

test("admin list paginates, combines filters and resets after search", async ({
  page,
}) => {
  await page.route("**/api/admin/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const items = Array.from({ length: 45 }, (_, i) => ({
      id: `item-${i}`,
      name: `Barang ${String(i).padStart(2, "0")}`,
      sku: `SKU-${i}`,
      kind: "MATERIAL",
      unit: { code: "g" },
      quantity: "10",
      incomingCost: "100",
    }));
    return route.fulfill({
      json: path.endsWith("/me")
        ? { email: "test@example.invalid" }
        : path.endsWith("/inventory")
          ? { units: [], suppliers: [], items, entries: [] }
          : path.endsWith("/audit")
            ? []
            : { expiringCount: 0, expiredCount: 0, expiring: [] },
    });
  });
  await page.goto("/admin/persediaan");
  const nav = page.getByRole("navigation", { name: "Halaman persediaan" });
  await expect(nav).toContainText("Halaman 1 dari 3");
  await nav.getByRole("button", { name: "Berikutnya" }).click();
  await expect(nav).toContainText("Halaman 2 dari 3");
  await page
    .getByRole("button", { name: "Urutkan Barang / SKU", exact: true })
    .click();
  await expect(nav).toContainText("Halaman 1 dari 3");
  await expect(
    page.locator('[data-slot="table"] tbody tr').first(),
  ).toContainText("Barang 00");
  await page
    .getByRole("button", { name: "Urutkan Barang / SKU", exact: true })
    .click();
  await expect(
    page.locator('[data-slot="table"] tbody tr').first(),
  ).toContainText("Barang 44");
  await expect(
    page.locator('[data-slot="table-head"]').first(),
  ).toHaveAttribute("aria-sort", "descending");
  await page.getByLabel("Cari barang", { exact: true }).fill("SKU-44");
  await expect(nav).toContainText("Halaman 1 dari 1");
  await expect(nav.getByRole("button", { name: "Berikutnya" })).toBeDisabled();
  await expect(page.locator(".admin-list-count")).toContainText("1 hasil");
  await page.getByLabel("Cari barang", { exact: true }).fill("missing");
  await expect(
    page.getByText("Tidak ada data yang cocok.", { exact: true }),
  ).toBeVisible();
});

test("receipt search queries the server and can reach records beyond the initial snapshot", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route("**/api/admin/**", (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname;
    if (path.endsWith("/lists/receipts")) {
      requests.push(url.search);
      return route.fulfill({
        json: {
          items: [],
          total: 45,
          page: Number(url.searchParams.get("page")),
          pages: 3,
        },
      });
    }
    return route.fulfill({
      json: path.endsWith("/me")
        ? { email: "test@example.invalid" }
        : path.endsWith("/inventory")
          ? { units: [], suppliers: [], items: [], entries: [] }
          : path.endsWith("/audit")
            ? []
            : { expiringCount: 0, expiredCount: 0, expiring: [] },
    });
  });
  await page.goto("/admin/penerimaan");
  const nav = page.getByRole("navigation", { name: "Halaman transaksi" });
  await expect(nav.getByRole("button", { name: "Berikutnya" })).toBeEnabled();
  await nav.getByRole("button", { name: "Berikutnya" }).click();
  await expect
    .poll(() => requests.some((q) => q.includes("page=2")))
    .toBe(true);
  await page.getByLabel("Cari transaksi", { exact: true }).fill("OLD-BATCH");
  await expect
    .poll(() =>
      requests.some((q) => q.includes("q=OLD-BATCH") && q.includes("page=1")),
    )
    .toBe(true);
});
