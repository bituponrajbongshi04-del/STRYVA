import { NextResponse } from "next/server";
import { requireOwnerAdmin } from "@/lib/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireOwnerAdmin();
  const headers = { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" };
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status, headers });

  const { data, error } = await auth.admin
    .from("security_events")
    .select("id,created_at,severity,event_type,actor_id,ip_hash,request_path,details")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) return NextResponse.json({ error: "Security event feed is not available. Apply the latest database migration." }, { status: 503, headers });
  return NextResponse.json({ events: data ?? [] }, { headers });
}
