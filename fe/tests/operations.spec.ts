import { expect, test } from "@playwright/test";
import { initialCatalog } from "../src/lib/catalog";

test("admin operational routes load and catalog publication requires review", async ({
  page,
  isMobile,
}) => {
  const commands: unknown[] = [];
  await page.route("**/api/admin/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (route.request().method() === "POST") {
      commands.push(route.request().postDataJSON());
      return route.fulfill({ json: { ok: true } });
    }
    const payload = path.endsWith("/history")
      ? { items: [], total: 0, page: 1, pages: 1 }
      : path.endsWith("/me")
        ? { email: "test@example.invalid" }
        : path.endsWith("/inventory")
          ? { units: [], suppliers: [], items: [], entries: [] }
          : path.endsWith("/audit")
            ? []
            : path.endsWith("/operations")
              ? { catalog: null, events: [] }
              : { expiringCount: 0, expiredCount: 0, expiring: [] };
    await route.fulfill({ json: payload });
  });
  await page.goto("/admin/katalog");
  await expect(
    page
      .getByRole("heading", { name: "Katalog & parcel", exact: true })
      .first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tinjau katalog awal 2026" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText(initialCatalog.version);
  expect(commands).toHaveLength(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Tinjau katalog awal 2026" }),
  ).toBeFocused();
  await page.getByRole("button", { name: "Tinjau katalog awal 2026" }).click();
  await dialog.getByRole("button", { name: "Simpan pencatatan" }).click();
  await expect(dialog).toHaveCount(0);
  expect(commands).toHaveLength(1);
  for (const [path, title] of [
    ["resep", "Catat resep"],
    ["produksi", "Produksi dari bahan"],
    ["pengemasan", "Kemas kue ke toples"],
    ["pesanan", "Catat permintaan pelanggan"],
    ["laporan", "Ringkasan penyerahan"],
  ]) {
    await page.goto(`/admin/${path}`);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    if (isMobile)
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
  }
});
