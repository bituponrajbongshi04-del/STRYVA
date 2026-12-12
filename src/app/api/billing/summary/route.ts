import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const { data, error } = await supabase.from("billing_subscriptions")
      .select("plan_key,status,currency_code,unit_amount,billing_interval,current_period_starts_at,current_period_ends_at,trial_ends_at,canceled_at,scheduled_change,updated_at")
      .eq("user_id", user.id).maybeSingle();
    if (error) return NextResponse.json({ error: "Could not load subscription." }, { status: 500 });
    return NextResponse.json({ subscription: data || { plan_key: "free", status: "inactive" } }, {
      headers: { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" }
    });
  } catch {
    return NextResponse.json({ error: "Billing service is not configured." }, { status: 503 });
  }
}
