"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { photoReferences } from "@/lib/photo-references";

export function PhotoGuide() {
  return (
    <aside
      className="photo-guide-controls"
      aria-label="Panduan pemotretan untuk review klien"
    >
      <label className="guide-toggle">
        <input type="checkbox" id="photo-guide-toggle" />
        Panduan foto
      </label>
      <Dialog.Root>
        <Dialog.Trigger className="guide-source-trigger">
          Shot list & sumber ↗
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content className="sheet photo-guide-sheet">
            <div className="sheet-top">
              <Dialog.Title>Panduan pemotretan</Dialog.Title>
              <Dialog.Close
                className="icon-button"
                aria-label="Tutup panduan foto"
              >
                ×
              </Dialog.Close>
            </div>
            <Dialog.Description>
              Foto stok hanya membantu memahami komposisi, cahaya, dan suasana.
              Semua produk, kemasan, serta tim harus diganti dengan dokumentasi
              Alma sebelum launch.
            </Dialog.Description>
            <div className="guide-shot-list">
              {Object.entries(photoReferences).map(([key, item]) => (
                <article key={key}>
                  <h3>{key.toUpperCase()}</h3>
                  <p>{item.brief}</p>
                  <a
                    href={`https://www.pexels.com/photo/${item.page}/`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Sumber: {item.author} / Pexels ↗
                  </a>
                </article>
              ))}
              <article>
                <h3>TIM, TOKO & JOURNAL</h3>
                <p>
                  Foto pemilik atau tim yang sebenarnya, suasana toko, dan
                  aktivitas nyata. Cahaya jendela, sudut natural, portrait 4:5
                  dan landscape 3:2. Dapatkan persetujuan orang yang difoto.
                  Jangan gunakan model stok seolah-olah tim Alma.
                </p>
              </article>
            </div>
            <a
              className="text-link"
              href="https://www.pexels.com/license/"
              target="_blank"
              rel="noreferrer"
            >
              Lisensi Pexels ↗
            </a>
            <p className="fine-print">
              Tidak ada dukungan atau hubungan komersial yang tersirat dari
              fotografer. Referensi cookies tidak menentukan resep, ukuran, atau
              kemasan Alma.
            </p>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </aside>
  );
}
