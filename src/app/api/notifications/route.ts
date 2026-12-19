import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" };

async function currentUser() {
  const supabase = await getSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return { supabase, user: error ? null : user };
}

export async function GET() {
  try {
    const { supabase, user } = await currentUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });

    const [{ data, error }, { count, error: countError }] = await Promise.all([
      supabase.from("notifications")
        .select("id,title,body,category,action_url,metadata,read_at,email_status,email_sent_at,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase.from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .is("read_at", null),
    ]);

    if (error || countError) {
      return NextResponse.json({ error: "Could not load notifications." }, { status: 500, headers });
    }
    return NextResponse.json({ notifications: data ?? [], unreadCount: count ?? 0 }, { headers });
  } catch {
    return NextResponse.json({ error: "Notification service is unavailable." }, { status: 503, headers });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { supabase, user } = await currentUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers });

    const body = await request.json().catch(() => null);
    const id = typeof body?.id === "string" ? body.id : "";
    if (!id) return NextResponse.json({ error: "A notification ID is required." }, { status: 400, headers });

    const { data, error } = await supabase.from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id,read_at")
      .maybeSingle();

    if (error) return NextResponse.json({ error: "Could not update notification." }, { status: 500, headers });
    if (!data) return NextResponse.json({ error: "Notification not found." }, { status: 404, headers });
    return NextResponse.json({ notification: data }, { headers });
  } catch {
    return NextResponse.json({ error: "Invalid notification request." }, { status: 400, headers });
  }
}
