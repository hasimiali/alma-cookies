import { expect, test } from "@playwright/test";

test("custom jars update visually and persist locally", async ({ page }) => {
  await page.goto("/#racik");
  const section = page.getByRole("region", {
    name: "Satu toples. Caramu sendiri.",
  });
  await expect(
    section.getByRole("button", { name: "Simpan racikan" }),
  ).toBeDisabled();
  await section
    .getByRole("button", { name: "Contoh B · Tinggi", exact: true })
    .click();
  await expect(section.getByRole("img")).toHaveAttribute(
    "aria-label",
    /Contoh B · Tinggi, belum diisi/,
  );
  await section.getByRole("button", { name: /Contoh kue B Simulasi/ }).click();
  await expect(section.getByRole("img")).toHaveAttribute(
    "aria-label",
    /Contoh kue B/,
  );
  await section.getByRole("button", { name: /Contoh kue C Simulasi/ }).click();
  await expect(section.getByRole("img")).toHaveAttribute(
    "aria-label",
    /Contoh kue C/,
  );
  await section.getByRole("button", { name: "Simpan racikan" }).click();
  await expect(section.getByRole("status")).toContainText("Racikan tersimpan");
  await page.reload();
  await expect(section.locator(".custom-saved li")).toHaveCount(1);
  await section.getByRole("button", { name: /Buka racikan/ }).click();
  await expect(section.getByRole("img")).toHaveAttribute(
    "aria-label",
    /Contoh B · Tinggi, Contoh kue C/,
  );
  await section.getByRole("button", { name: "Simpan racikan" }).click();
  await expect(section.getByRole("status")).toContainText("sudah tersimpan");
  await section.getByRole("button", { name: /Hapus racikan/ }).click();
  await expect(section.locator(".custom-saved li")).toHaveCount(0);
});

test("parcel structure is fixed and each jar gets its own cookie", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#racik");
  const section = page.locator("#racik");
  await section
    .getByRole("button", { name: "Racik parcel", exact: true })
    .click();
  await expect(section.getByRole("img")).toHaveCount(2);
  await section.getByRole("button", { name: /Contoh kue A Simulasi/ }).click();
  await section
    .getByRole("button", { name: "Toples 2 · Kosong", exact: true })
    .click();
  await section.getByRole("button", { name: /Contoh kue B Simulasi/ }).click();
  await expect(section.getByRole("img").nth(0)).toHaveAttribute(
    "aria-label",
    /Bulat, Contoh kue A/,
  );
  await expect(section.getByRole("img").nth(1)).toHaveAttribute(
    "aria-label",
    /Tinggi, Contoh kue B/,
  );
  await section.getByRole("button", { name: /Contoh parcel Trio/ }).click();
  await expect(section.getByRole("img")).toHaveCount(3);
  await expect(
    section.getByRole("button", { name: "Simpan racikan" }),
  ).toBeDisabled();
  await section.getByRole("button", { name: /Contoh parcel Duo/ }).click();
  await expect(
    section.getByRole("button", { name: "Simpan racikan" }),
  ).toBeEnabled();
  await section.getByRole("button", { name: "Simpan racikan" }).click();
  await page.reload();
  await section.getByRole("button", { name: /Buka racikan/ }).click();
  await expect(section.getByRole("img")).toHaveCount(2);
  await expect(section.locator(".custom-summary")).toContainText(
    "Contoh kue B",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("storage errors do not report successful saves", async ({ page }) => {
  await page.goto("/#racik");
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error("blocked");
    };
  });
  await page
    .locator("#racik")
    .getByRole("button", { name: /Contoh kue A Simulasi/ })
    .click();
  await page.getByRole("button", { name: "Simpan racikan" }).click();
  await expect(page.locator(".custom-status")).toContainText(
    "Penyimpanan tidak tersedia",
  );
  await expect(page.locator(".custom-saved li")).toHaveCount(0);
});
