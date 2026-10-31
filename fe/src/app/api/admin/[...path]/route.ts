import type { NextRequest } from "next/server";

// A fixed-target proxy keeps the API private and cookies same-origin.
async function proxy(request: NextRequest) {
  const base = process.env.BACKEND_URL;
  if (!base)
    return Response.json(
      { message: "Backend belum dikonfigurasi." },
      { status: 503 },
    );
  const headers = new Headers();
  for (const key of ["content-type", "cookie", "origin"])
    if (request.headers.has(key)) headers.set(key, request.headers.get(key)!);
  // Never trust client-supplied forwarding headers. The API login limiter
  // intentionally shares one bucket for this proxy until trusted edge IPs exist.
  try {
    const upstream = await fetch(new URL(request.nextUrl.pathname, base), {
      method: request.method,
      headers,
      body: request.method === "GET" ? undefined : await request.text(),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(10000),
    });
    const responseHeaders = new Headers({ "Cache-Control": "no-store" });
    if (upstream.headers.has("content-type"))
      responseHeaders.set(
        "content-type",
        upstream.headers.get("content-type")!,
      );
    for (const cookie of upstream.headers.getSetCookie())
      responseHeaders.append("set-cookie", cookie);
    return new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return Response.json(
      {
        message:
          "Backend tidak dapat dihubungi. Periksa data sebelum mengulang transaksi.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
