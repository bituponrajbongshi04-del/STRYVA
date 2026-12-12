import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const { data: subscription, error } = await supabase.from("billing_subscriptions")
      .select("provider_customer_id,provider_subscription_id")
      .eq("user_id", user.id).maybeSingle();
    if (error) return NextResponse.json({ error: "Could not load billing account." }, { status: 500 });
    if (!subscription?.provider_customer_id) return NextResponse.json({ error: "No paid billing account is linked yet." }, { status: 404 });
    const apiKey = process.env.PADDLE_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Billing portal is not configured yet." }, { status: 503 });
    const baseUrl = process.env.PADDLE_ENVIRONMENT === "sandbox" ? "https://sandbox-api.paddle.com" : "https://api.paddle.com";
    const response = await fetch(`${baseUrl}/customers/${encodeURIComponent(subscription.provider_customer_id)}/portal-sessions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(subscription.provider_subscription_id ? { subscription_ids: [subscription.provider_subscription_id] } : {}),
      cache: "no-store"
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return NextResponse.json({ error: "Could not open the billing portal." }, { status: 502 });
    const portalUrl = payload.data?.urls?.subscriptions?.[0]?.view_subscription || payload.data?.urls?.general?.overview;
    if (!portalUrl || typeof portalUrl !== "string" || !portalUrl.startsWith("https://")) return NextResponse.json({ error: "Billing portal link was not returned." }, { status: 502 });
    return NextResponse.json({ portalUrl }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not open billing portal." }, { status: 500 });
  }
}
