import type { Metadata } from "next";
import { AdminPanel } from "./panel";
import "./admin.css";

export const metadata: Metadata = {
  title: "Admin — Alma Cookies",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminPanel />;
}
