import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPanel } from "./panel";
import "./admin.css";

export const metadata: Metadata = {
  title: "Admin — Alma Cookies",
  robots: { index: false, follow: false },
};
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense fallback={<p>Memuat workspace…</p>}>
        <AdminPanel />
      </Suspense>
      {children}
    </>
  );
}
