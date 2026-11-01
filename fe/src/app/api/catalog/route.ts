import { NextResponse } from "next/server";
import { initialCatalog } from "@/lib/catalog";

export async function GET() {
  try {
    const response = await fetch(
      `${process.env.BACKEND_URL ?? "http://127.0.0.1:4000"}/api/catalog`,
      { cache: "no-store", signal: AbortSignal.timeout(4000) },
    );
    if (response.ok) {
      const data = await response.json();
      if (data?.variants && data?.jars && data?.cookies && data?.parcels)
        return NextResponse.json(data, {
          headers: { "Cache-Control": "no-store" },
        });
    }
  } catch {}
  return NextResponse.json(initialCatalog, {
    headers: { "Cache-Control": "no-store" },
  });
}
