import { NextResponse } from "next/server";
import { requireOwnerAdmin } from "@/lib/admin";

export const runtime = "nodejs";

export async function GET() {
  const auth = await requireOwnerAdmin();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" } }
    );
  }
  return NextResponse.json(
    { ok: true, email: auth.user.email },
    { headers: { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" } }
  );
}
