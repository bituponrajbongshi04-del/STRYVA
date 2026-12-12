import { NextRequest, NextResponse } from "next/server";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path.startsWith("/_next") || path.startsWith("/api/admin") || path === "/admin" ||
      path === "/maintenance" || path.startsWith("/auth") || path.startsWith("/api/auth") ||
      path === "/favicon.ico" || path.startsWith("/zyvoryn-")) return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.next();

  try {
    const response = await fetch(`${url}/rest/v1/platform_control?id=eq.global&select=settings`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store"
    });
    if (!response.ok) return NextResponse.next();
    const rows = await response.json();
    const settings = rows?.[0]?.settings;
    if (settings?.maintenance?.enabled) {
      if (path.startsWith("/api/")) return NextResponse.json({ error: "ZYVORYN is temporarily under maintenance." }, { status: 503, headers: { "Cache-Control": "no-store" } });
      return NextResponse.rewrite(new URL("/maintenance", request.url));
    }
    if (settings?.lockdown?.enabled && (path.startsWith("/api/billing/checkout") || path.startsWith("/api/billing/portal"))) {
      return NextResponse.json({ error: "Checkout is temporarily disabled for platform safety." }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
  } catch {
    // Availability-first: an unavailable control store must not lock out every user.
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!.*\\.).*)"] };
