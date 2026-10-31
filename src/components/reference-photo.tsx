import Image from "next/image";
import { photoReferences, type PhotoKey } from "@/lib/photo-references";

export function ReferencePhoto({
  photo,
  priority = false,
}: {
  photo: PhotoKey;
  priority?: boolean;
}) {
  const item = photoReferences[photo];
  return (
    <div className={`reference-photo photo-${photo}`}>
      <Image
        src={`/references/${item.id}.jpg`}
        alt={`Foto referensi stok, bukan produk Alma: ${item.alt}`}
        fill
        sizes="(max-width: 760px) 100vw, 50vw"
        preload={priority}
        className="reference-image"
      />
      <span className="reference-badge">
        FOTO REFERENSI · BUKAN PRODUK ALMA
      </span>
      <div className="photo-direction">
        <span className="eyebrow">
          ARAHAN PEMOTRETAN / {photo.toUpperCase()}
        </span>
        <p>{item.brief}</p>
        <span className="photo-credit">
          {item.author} / Pexels · sumber di Panduan foto
        </span>
      </div>
    </div>
  );
}
