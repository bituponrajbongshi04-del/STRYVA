import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const { data, error } = await supabase.from("billing_subscriptions").select("plan_key,status,current_period_ends_at").eq("user_id", user.id).maybeSingle();
    if (error) return NextResponse.json({ error: "Could not verify membership." }, { status: 503 });
    const active = !!data && ["active", "trialing"].includes(data.status) && ["creator_plus", "creator_pro", "studio"].includes(data.plan_key);
    const plan = active ? data.plan_key : "free";
    return NextResponse.json({ plan, status: active ? data.status : "inactive", paid: active, watermarkRequired: !active, youtubeStreaming: true, allSupportedDestinations: active, unlimitedSessions: active, simultaneousMultistream: active && plan === "studio", currentPeriodEndsAt: data?.current_period_ends_at || null }, { headers: { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" } });
  } catch { return NextResponse.json({ error: "Membership service unavailable." }, { status: 503 }); }
}
