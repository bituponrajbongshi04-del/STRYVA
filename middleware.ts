import { NextRequest, NextResponse } from "next/server";

const jsonError = (message: string, status = 503) =>
  NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const method = request.method.toUpperCase();
  const isApi = path.startsWith("/api/");
  const isWrite = ["POST", "PUT", "PATCH", "DELETE"].includes(method);

  if (path.startsWith("/_next") || path.startsWith("/api/admin") || path === "/admin" ||
      path === "/maintenance" || path === "/admin/login" || path === "/login" || path === "/signup" || path === "/forgot-password" || path === "/reset-password" || path === "/verify-email" || path.startsWith("/auth") || path.startsWith("/api/auth") ||
      path === "/favicon.ico" || path.startsWith("/zyvoryn-")) return NextResponse.next();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    return isApi && isWrite && path !== "/api/billing/webhook"
      ? jsonError("Platform safety controls are unavailable. Please retry shortly.")
      : NextResponse.next();
  }

  try {
    const response = await fetch(`${url}/rest/v1/platform_control?id=eq.global&select=settings`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store"
    });
    if (!response.ok) {
      return isApi && isWrite && path !== "/api/billing/webhook"
        ? jsonError("Platform safety controls could not be verified. Please retry shortly.")
        : NextResponse.next();
    }
    const rows = await response.json();
    const settings = rows?.[0]?.settings;

    if (settings?.maintenance?.enabled) {
      if (isApi && path !== "/api/billing/webhook") return jsonError("ZYVORYN is temporarily under maintenance.");
      if (!isApi) return NextResponse.rewrite(new URL("/maintenance", request.url));
    }

    if (settings?.lockdown?.enabled && isApi && isWrite && path !== "/api/billing/webhook") {
      return jsonError("Platform security lockdown is active. Changes are temporarily paused.");
    }
  } catch {
    return isApi && isWrite && path !== "/api/billing/webhook"
      ? jsonError("Platform safety controls could not be reached. Please retry shortly.")
      : NextResponse.next();
  }

  return NextResponse.next();
}

export const config = { matcher: ["/((?!.*\\.).*)"] };
