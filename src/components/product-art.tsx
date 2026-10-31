type Props = { tone?: "classic" | "cocoa" | "gift"; hero?: boolean };

export function ProductArt({ tone = "classic", hero = false }: Props) {
  return (
    <div
      className={`product-art art-${tone} ${hero ? "art-hero" : ""}`}
      role="img"
      aria-label="Ilustrasi konsep toples dan kemasan, bukan foto produk Alma"
    >
      <div className="art-halo" />
      {(tone === "gift" || hero) && (
        <div className="gift-box">
          <span>ALMA</span>
          <i />
          <small>A LITTLE SOMETHING, SHARED.</small>
        </div>
      )}
      <div className="jar jar-back">
        <div className="jar-lid" />
        <div className="jar-glass">
          <div className="cookie-fill" />
          <div className="jar-label">
            <small>SEBUAH PERHATIAN KECIL</small>
            <strong>ALMA</strong>
            <span>C O O K I E S</span>
            <i>Untuk dibagikan.</i>
          </div>
        </div>
      </div>
      <div className="jar jar-front">
        <div className="jar-lid" />
        <div className="jar-glass">
          <div className="cookie-fill" />
          <div className="jar-label">
            <small>SEBUAH PERHATIAN KECIL</small>
            <strong>ALMA</strong>
            <span>C O O K I E S</span>
            <i>Untuk dibagikan.</i>
          </div>
        </div>
      </div>
      <div className="loose-cookie cookie-one" />
      <div className="loose-cookie cookie-two" />
      <div className="art-shadow" />
    </div>
  );
}
