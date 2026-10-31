// Development fixtures only. Replace with the verified admin-managed catalog later.
export const jarOptions = [
  { id: "round", name: "Contoh A · Bulat", shape: "round" },
  { id: "tall", name: "Contoh B · Tinggi", shape: "tall" },
] as const;

export const cookieOptions = [
  {
    id: "butter",
    name: "Contoh kue A",
    description: "Simulasi kue bulat keemasan.",
    color: "#c68c48",
    detail: "plain",
  },
  {
    id: "cocoa",
    name: "Contoh kue B",
    description: "Simulasi kue bulat berwarna gelap.",
    color: "#65402d",
    detail: "chips",
  },
  {
    id: "flower",
    name: "Contoh kue C",
    description: "Simulasi kue berbentuk bunga.",
    color: "#e2b66c",
    detail: "flower",
  },
] as const;

export type JarId = (typeof jarOptions)[number]["id"];
export type CookieId = (typeof cookieOptions)[number]["id"];
export const parcelOptions: { id: string; name: string; jars: JarId[] }[] = [
  { id: "duo", name: "Contoh parcel Duo", jars: ["round", "tall"] },
  { id: "trio", name: "Contoh parcel Trio", jars: ["round", "round", "tall"] },
];

export type Recipe = {
  mode: "jar" | "parcel";
  container: string;
  cookies: CookieId[];
};
export type SavedRecipe = Recipe & { id: string };
export const recipeStorageKey = "alma-custom-recipes-v1";
export const recipeEvent = "alma-recipes-change";
export function recipeJars(
  recipe: Pick<Recipe, "mode" | "container">,
): readonly JarId[] {
  if (recipe.mode === "jar")
    return jarOptions.some((jar) => jar.id === recipe.container)
      ? [recipe.container as JarId]
      : [];
  return (
    parcelOptions.find((parcel) => parcel.id === recipe.container)?.jars ?? []
  );
}
export function isCompleteRecipe(value: unknown): value is Recipe {
  if (!value || typeof value !== "object") return false;
  const recipe = value as Partial<Recipe>;
  if (
    (recipe.mode !== "jar" && recipe.mode !== "parcel") ||
    typeof recipe.container !== "string" ||
    !Array.isArray(recipe.cookies)
  )
    return false;
  const jars = recipeJars({ mode: recipe.mode, container: recipe.container });
  return (
    jars.length > 0 &&
    recipe.cookies.length === jars.length &&
    Array.from(recipe.cookies).every((id) =>
      cookieOptions.some((cookie) => cookie.id === id),
    )
  );
}
export function readRecipes(raw: string): SavedRecipe[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value)
      ? value
          .filter(
            (entry): entry is SavedRecipe =>
              isCompleteRecipe(entry) &&
              "id" in entry &&
              typeof entry.id === "string",
          )
          .slice(0, 10)
      : [];
  } catch {
    return [];
  }
}
export function recipeName(recipe: Recipe) {
  return recipe.mode === "jar"
    ? jarOptions.find((jar) => jar.id === recipe.container)?.name
    : parcelOptions.find((parcel) => parcel.id === recipe.container)?.name;
}
