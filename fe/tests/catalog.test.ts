import { describe, expect, it } from "vitest";
import {
  initialCatalog as c,
  quote,
  whatsappMessage,
  whatsappUrl,
} from "../src/lib/catalog";
describe("Alma pricing and WhatsApp", () => {
  const parcel = {
    mode: "parcel" as const,
    container: "parcel-1",
    cookies: ["cookie-22", "cookie-10"],
    quantity: 3,
  };
  it("charges packaging exactly once per unit and respects quantities", () => {
    const result = quote(c, parcel);
    expect(result.packaging).toBe(46000);
    expect(result.unitPrice).toBe(200000);
    expect(result.subtotal).toBe(600000);
  });
  it("rejects missing, mismatched, unsafe and unavailable selections", () => {
    expect(() => quote(c, { ...parcel, cookies: ["cookie-22"] })).toThrow();
    expect(() =>
      quote(c, {
        mode: "jar",
        container: "sedang",
        cookies: ["cookie-20"],
        quantity: 1,
      }),
    ).toThrow();
    for (const quantity of [0, 100, 1.5, NaN])
      expect(() => quote(c, { ...parcel, quantity })).toThrow();
    expect(() => quote(c, { ...parcel, mode: "bad" as "jar" })).toThrow();
  });
  it("keeps all slot details and distinguishes enquiry, shipping and subtotal", () => {
    const message = whatsappMessage(
      c,
      [parcel],
      "Ali",
      "Untuk keluarga & teman",
    );
    expect(message).toContain("Triple Choco Crunchy / Hexa / 360 g");
    expect(message).toContain("Almon Cookies / Hexa / 350 g");
    expect(message).toContain("Rp 600.000");
    expect(message).toContain("bukan pesanan terkonfirmasi");
    expect(message).toContain("Ongkir dan total akhir: mohon dikonfirmasi");
    const url = new URL(whatsappUrl(message));
    expect(url.pathname).toBe("/6285183170436");
    expect(url.searchParams.get("text")).toBe(message);
  });
  it("contains no private cost or recipe fields and all variants are positive", () => {
    expect(c.variants).toHaveLength(116);
    expect(c.cookies).toHaveLength(14);
    expect(c.variants.every((v) => v.price >= 1000 && v.grams > 0)).toBe(true);
    expect(JSON.stringify(c)).not.toMatch(
      /ingredients|overhead|password|recipe|cost/,
    );
  });
});
