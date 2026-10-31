import { expect, test } from "@playwright/test";

test("storefront navigation stays bold and usable across phone, tablet and desktop", async ({
  page,
}) => {
  await page.goto("/");
  for (const width of [320, 768, 1100, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const header = page.locator("header.header");
    const saved = header.getByRole("button", { name: /Pilihan saya/ });
    await expect(saved).toBeVisible();
    const menu = header.getByRole("button", {
      name: "Buka navigasi",
      exact: true,
    });
    const nav = header.getByRole("navigation", { name: "Navigasi utama" });
    if (width <= 1100) {
      await expect(nav).toBeHidden();
      await menu.click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("navigation")).toBeVisible();
      await expect(dialog.getByRole("link").first()).toHaveCSS(
        "font-weight",
        "700",
      );
      await page.keyboard.press("Escape");
      await expect(menu).toBeFocused();
    } else {
      await expect(menu).toBeHidden();
      await expect(nav).toBeVisible();
      await expect(nav).toHaveCSS("font-size", "16px");
      await expect(nav).toHaveCSS("text-transform", "uppercase");
      const navBox = await nav.boundingBox();
      const savedBox = await saved.boundingBox();
      expect(navBox!.x + navBox!.width).toBeLessThan(savedBox!.x);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  }
});

test("catalog filters, saved selections, persistence and dialog keyboard handling", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Kebaikan kecil",
  );
  await expect(page.locator(".product-card")).toHaveCount(3);
  await page.getByRole("button", { name: "Bingkisan", exact: true }).click();
  await expect(page.locator(".product-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Simpan pilihan +" }).click();
  await page.getByRole("button", { name: /Pilihan saya/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Bingkisan Alma");
  await expect(page.getByRole("dialog")).toContainText(
    "bukan keranjang belanja",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /Pilihan saya/ }),
  ).toBeFocused();
  await page.reload();
  await expect(
    page.getByRole("button", { name: /Pilihan saya/ }),
  ).toContainText("01");
  await page.getByRole("button", { name: /Pilihan saya/ }).click();
  await page.getByRole("button", { name: "Hapus pilihan" }).click();
  await expect(page.getByRole("dialog")).toContainText("Belum ada pilihan");
});

test("hero gallery supports slide controls, keyboard, swipe and collection navigation", async ({
  page,
}) => {
  await page.goto("/");
  const hero = page.getByRole("region", { name: "Inspirasi Alma" });
  const status = hero.getByRole("status");
  await expect(status).toContainText("01 / 03");
  const photo = hero.locator('[data-active="true"] img');
  const initialSource = await photo.getAttribute("src");
  await hero.getByRole("button", { name: "Foto hero berikutnya" }).click();
  await expect(status).toContainText("02 / 03");
  await expect(hero.getByRole("heading", { level: 1 })).toContainText(
    "Jeda sejenak.",
  );
  await expect(
    hero.getByRole("link", { name: "Lihat lebih dekat" }),
  ).toHaveAttribute("href", "#inside-the-jar");
  await expect(photo).not.toHaveAttribute("src", initialSource!);
  await hero.getByRole("button", { name: "Foto hero sebelumnya" }).focus();
  await page.keyboard.press("Enter");
  await expect(status).toContainText("01 / 03");
  await page.keyboard.press("Enter");
  await expect(status).toContainText("03 / 03");
  await expect(hero.getByRole("heading", { level: 1 })).toContainText(
    "Sebuah perhatian.",
  );
  await expect(
    hero.getByRole("link", { name: "Jelajahi bingkisan" }),
  ).toHaveAttribute("href", "#bingkisan");
  await hero.getByRole("button", { name: "Foto 1:", exact: false }).click();
  await expect(status).toContainText("01 / 03");
  await hero.locator(".hero-background").dispatchEvent("touchstart", {
    changedTouches: [{ identifier: 0, clientX: 260, clientY: 200 }],
  });
  await hero.locator(".hero-background").dispatchEvent("touchend", {
    changedTouches: [{ identifier: 0, clientX: 100, clientY: 205 }],
  });
  await expect(status).toContainText("02 / 03");
  await hero.getByRole("button", { name: "Foto 1:", exact: false }).click();
  await hero.getByRole("link", { name: "Jelajahi koleksi" }).click();
  await expect(page).toHaveURL(/#koleksi$/);
  await expect(page.locator(".header")).toHaveClass(/header-scrolled/);
});

test("contextual photos load without decorative stars or guide controls", async ({
  page,
}) => {
  await page.goto("/");
  const photo = page.locator('.hero-visual [data-active="true"] img');
  await expect(photo).toBeVisible();
  await expect
    .poll(() =>
      photo.evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await expect(
    page.getByRole("checkbox", { name: "Panduan foto" }),
  ).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("✳");
  await expect(page.locator("body")).not.toContainText(
    /foto referensi|design preview/i,
  );
  await expect(
    page.locator(".preview-bar, .reference-badge, .hero-reference"),
  ).toHaveCount(0);
  await expect(page.locator(".featured-object img")).toHaveAttribute(
    "alt",
    /Toples kaca/,
  );
  const inside = page.locator(".inside-visual img");
  const initialSource = await inside.getAttribute("src");
  await page.getByRole("button", { name: "02 / DETAIL", exact: true }).click();
  await expect(inside).not.toHaveAttribute("src", initialSource!);
  await expect(page.locator(".journal-card img")).toHaveCount(3);
  for (const image of await page.locator(".journal-card img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        image.evaluate((element) => (element as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0);
  }
});

test("editorial chapters respond to collection and detail selection", async ({
  page,
}) => {
  await page.goto("/");
  const featured = page.getByRole("region", {
    name: "Small jar. Big feeling.",
  });
  await featured.getByRole("button", { name: /Toples Pilihan/ }).click();
  await expect(featured.getByRole("heading", { level: 3 })).toHaveText(
    "Toples Pilihan",
  );
  await expect(
    featured.getByRole("link", { name: "Jelajahi Toples Pilihan" }),
  ).toHaveAttribute("href", "/koleksi/toples-pilihan");
  await page.getByRole("button", { name: "02 / DETAIL", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Little details." }),
  ).toBeVisible();
  await expect(page.locator(".inside-visual")).toHaveClass(/inside-detail/);
  await page.getByRole("button", { name: "Cerita berikutnya" }).click();
  await expect(
    page.getByRole("button", { name: "Cerita sebelumnya" }),
  ).toBeEnabled();
  await expect(page.locator(".journal-card")).toHaveCount(3);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("product routes, FAQ and layout work with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/koleksi/toples-klasik");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Toples Klasik",
  );
  await expect(page.getByRole("main")).toContainText(
    "Konsep desain, belum dijual",
  );
  await page.getByRole("link", { name: "← Kembali ke koleksi" }).click();
  await page.getByRole("button", { name: "Bagaimana cara memesan?" }).click();
  await expect(
    page.getByRole("region", { name: "Bagaimana cara memesan?" }),
  ).toContainText("tidak menerima pembayaran");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "02 / Detail toples" }).click();
  await expect(
    page.getByRole("button", { name: "02 / Detail toples" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("mobile navigation is dismissible and navigates", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Mobile-only navigation");
  await page.goto("/");
  await page.getByRole("button", { name: "Buka navigasi" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("navigation", { name: "Navigasi seluler" })
    .getByRole("link", { name: "Bingkisan" })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/#bingkisan$/);
});
