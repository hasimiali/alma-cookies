import { expect, test } from "@playwright/test";

test("photography guide is linked and includes interactive website mockups", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Panduan foto" }).click();
  await expect(page).toHaveURL(/\/panduan-foto$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "pemotretan",
  );
  await expect(page.locator(".photo-guide-link")).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Dua cara membuat isi berubah." }),
  ).toBeVisible();
  const mockup = page.locator(".guide-mockup").first();
  await mockup.getByRole("button", { name: "Contoh B · Tinggi" }).click();
  await mockup.getByRole("button", { name: "Contoh kue C" }).click();
  await expect(mockup.getByRole("img")).toHaveAttribute(
    "aria-label",
    /Tinggi, Contoh kue C/,
  );
  const parcel = page.locator(".guide-mockup").nth(1);
  await parcel.getByRole("button", { name: "Edit slot 2" }).click();
  await parcel.getByRole("button", { name: "Contoh kue A" }).click();
  await expect(parcel.getByRole("img").nth(1)).toHaveAttribute(
    "aria-label",
    /Contoh kue A/,
  );
  for (const image of await page.locator(".guide-example img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        image.evaluate((element) => (element as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("link", { name: "Kembali ke konfigurator" }).click();
  await expect(page).toHaveURL(/\/#racik$/);
});
