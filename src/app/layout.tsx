import type { Metadata } from "next";
import "./globals.css";
import { PhotoGuide } from "@/components/photo-guide";

export const metadata: Metadata = {
  title: "Alma Cookies — Kebaikan kecil, untuk dibagikan",
  description:
    "Preview desain Alma Cookies. Jelajahi konsep koleksi dan bingkisan dalam suasana yang lebih hangat dan personal.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>
        {children}
        <PhotoGuide />
      </body>
    </html>
  );
}
