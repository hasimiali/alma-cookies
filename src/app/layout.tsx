import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Alma Cookies — Kebaikan kecil, untuk dibagikan",
  description:
    "Jelajahi koleksi dan inspirasi bingkisan Alma Cookies dalam suasana yang hangat dan personal.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
