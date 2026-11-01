import { expect, test } from "@playwright/test";

test("real jars have net weights, quantities, local persistence and accurate WhatsApp detail", async ({
  page,
}) => {
  await page.goto("/#racik");
  const section = page.locator("#racik");
  await expect(
    section.getByRole("img", {
      name: "Simulasi Hexa, belum diisi",
      exact: true,
    }),
  ).toBeVisible();
  const add = section.getByRole("button", { name: "Tambahkan ke rincian" });
  await expect(add).toBeDisabled();
  await section
    .getByRole("combobox", { name: "Kue toples 1", exact: true })
    .click();
  await page
    .getByRole("option", {
      name: "Coklat Keju · 400 g · Rp 97.000",
      exact: true,
    })
    .click();
  await section.getByLabel("Jumlah toples").fill("2");
  await expect(
    section.getByRole("img", {
      name: "Simulasi Hexa, Coklat Keju",
      exact: true,
    }),
  ).toBeVisible();
  await expect(section.locator(".shop-builder .shop-price")).toContainText(
    "Rp 194.000",
  );
  await add.click();
  await expect(section.getByRole("status")).toContainText("Pilihan tersimpan");
  await page.reload();
  await expect(section.locator(".shop-summary li")).toHaveCount(1);
  const link = section.getByRole("link", {
    name: "Kirim rincian ke WhatsApp ↗",
  });
  const url = new URL((await link.getAttribute("href"))!);
  expect(url.pathname).toBe("/6285183170436");
  expect(url.searchParams.get("text")).toContain("Coklat Keju / Hexa / 400 g");
  expect(url.searchParams.get("text")).toContain("Rp 194.000");
  expect(url.searchParams.get("text")).toContain("bukan pesanan terkonfirmasi");
  await section
    .getByRole("button", { name: "Hapus pilihan 1", exact: true })
    .click();
  await expect(section.locator(".shop-summary li")).toHaveCount(0);
});

test("parcel has fixed slots, independent cookies, packaging charged once per parcel", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#racik");
  const section = page.locator("#racik");
  await section
    .getByRole("button", { name: "Racik parcel", exact: true })
    .click();
  await expect(section.locator(".shop-slot")).toHaveCount(2);
  await expect(section.locator(".shop-preview-jars svg")).toHaveCount(2);
  await section
    .getByRole("combobox", { name: "Kue toples 1", exact: true })
    .click();
  await page
    .getByRole("option", {
      name: "Triple Choco Crunchy · 360 g · Rp 76.000",
      exact: true,
    })
    .click();
  await section
    .getByRole("combobox", { name: "Kue toples 2", exact: true })
    .click();
  await page
    .getByRole("option", {
      name: "Almon Cookies · 350 g · Rp 78.000",
      exact: true,
    })
    .click();
  await expect(section.locator(".shop-builder .shop-price")).toContainText(
    "Rp 200.000",
  );
  await expect(
    section.getByRole("img", {
      name: "Simulasi Hexa, Triple Choco Crunchy",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    section.getByRole("img", {
      name: "Simulasi Hexa, Almon Cookies",
      exact: true,
    }),
  ).toBeVisible();
  await section.getByLabel("Jumlah paket").fill("3");
  await expect(section.locator(".shop-builder .shop-price")).toContainText(
    "Rp 600.000",
  );
  await section.getByRole("button", { name: "Tambahkan ke rincian" }).click();
  await expect(section.locator(".shop-summary")).toContainText("Rp 600.000");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("blocked storage and invalid amounts cannot report successful save", async ({
  page,
}) => {
  await page.goto("/#racik");
  const section = page.locator("#racik");
  await section
    .getByRole("combobox", { name: "Kue toples 1", exact: true })
    .click();
  await page
    .getByRole("option", {
      name: "Coklat Keju · 400 g · Rp 97.000",
      exact: true,
    })
    .click();
  await section.getByLabel("Jumlah toples").fill("0");
  await expect(
    section.getByRole("button", { name: "Tambahkan ke rincian" }),
  ).toBeDisabled();
  await section.getByLabel("Jumlah toples").fill("1");
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error("blocked");
    };
  });
  await section.getByRole("button", { name: "Tambahkan ke rincian" }).click();
  await expect(section.getByRole("status")).toContainText(
    "Penyimpanan tidak tersedia",
  );
  await expect(section.locator(".shop-summary li")).toHaveCount(0);
});
