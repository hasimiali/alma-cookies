import { ReferencePhoto } from "./reference-photo";

type Props = { tone?: "classic" | "cocoa" | "gift"; hero?: boolean };

export function ProductArt({ tone = "classic", hero = false }: Props) {
  return (
    <div className={`product-art art-${tone} ${hero ? "art-hero" : ""}`}>
      <ReferencePhoto photo={hero ? "hero" : tone} priority={hero} />
    </div>
  );
}
