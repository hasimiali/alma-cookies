import { describe, expect, it } from "vitest";
import {
  isCompleteRecipe,
  readRecipes,
  recipeJars,
} from "../src/lib/configurator";

describe("recipe validation", () => {
  it("enforces fixed parcel contents and one cookie per jar", () => {
    expect(recipeJars({ mode: "parcel", container: "duo" })).toEqual([
      "round",
      "tall",
    ]);
    expect(
      isCompleteRecipe({
        mode: "parcel",
        container: "duo",
        cookies: ["butter", "flower"],
      }),
    ).toBe(true);
    expect(
      isCompleteRecipe({
        mode: "parcel",
        container: "duo",
        cookies: ["butter"],
      }),
    ).toBe(false);
    expect(
      isCompleteRecipe({
        mode: "jar",
        container: "round",
        cookies: ["butter", "cocoa"],
      }),
    ).toBe(false);
    expect(
      isCompleteRecipe({
        mode: "jar",
        container: "round",
        cookies: [["butter", "cocoa"]],
      }),
    ).toBe(false);
  });
  it("rejects unknown catalogs and malformed storage", () => {
    expect(
      isCompleteRecipe({
        mode: "jar",
        container: "unknown",
        cookies: ["butter"],
      }),
    ).toBe(false);
    expect(
      isCompleteRecipe({
        mode: "jar",
        container: "round",
        cookies: ["unknown"],
      }),
    ).toBe(false);
    expect(readRecipes("not json")).toEqual([]);
    expect(readRecipes('{"cookies":[]}')).toEqual([]);
    expect(
      readRecipes(
        '[null,{}, {"mode":"parcel","container":"duo","cookies":[]}]',
      ),
    ).toEqual([]);
  });
  it("restores only validated recipes with an identifier", () => {
    const recipe = {
      id: "saved",
      mode: "jar",
      container: "tall",
      cookies: ["cocoa"],
    };
    expect(
      readRecipes(
        JSON.stringify([
          recipe,
          { ...recipe, id: 3 },
          { ...recipe, cookies: [] },
        ]),
      ),
    ).toEqual([recipe]);
  });
});
