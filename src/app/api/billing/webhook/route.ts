import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function validSignature(raw: string, header: string | null, secret: string) {
  if (!header) return false;
  const fields = header.split(";").map(part => part.trim().split("="));
  const timestamp = fields.find(([key]) => key === "ts")?.[1];
  const signatures = fields.filter(([key]) => key === "h1").map(([, value]) => value).filter(Boolean);
  if (!timestamp || !signatures.length || !Number.isFinite(Number(timestamp)) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}:${raw}`).digest();
  return signatures.some(signature => {
    const supplied = Buffer.from(signature, "hex");
    return supplied.length === expected.length && timingSafeEqual(supplied, expected);
  });
}

function planFromPrice(priceId: string) {
  const map: Record<string, string> = {
    [process.env.PADDLE_PRICE_CREATOR_PLUS_MONTHLY || ""]: "creator_plus",
    [process.env.PADDLE_PRICE_CREATOR_PLUS_YEARLY || ""]: "creator_plus",
    [process.env.PADDLE_PRICE_CREATOR_PRO_MONTHLY || ""]: "creator_pro",
    [process.env.PADDLE_PRICE_CREATOR_PRO_YEARLY || ""]: "creator_pro",
    [process.env.PADDLE_PRICE_STUDIO_MONTHLY || ""]: "studio",
    [process.env.PADDLE_PRICE_STUDIO_YEARLY || ""]: "studio",
  };
  return map[priceId] || null;
}

export async function POST(request: NextRequest) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || !url || !serviceKey) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });

  const raw = await request.text();
  if (!validSignature(raw, request.headers.get("Paddle-Signature"), secret)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  const event = JSON.parse(raw);
  const eventId = event.event_id;
  const eventType = event.event_type;
  const data = event.data || {};
  if (!eventId || !eventType) return NextResponse.json({ error: "Invalid event payload." }, { status: 400 });

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error: eventError } = await admin.from("billing_webhook_events").insert({
    event_id: eventId, event_type: eventType, occurred_at: event.occurred_at || null
  });
  if (eventError?.code === "23505") return NextResponse.json({ received: true, duplicate: true });
  if (eventError) return NextResponse.json({ error: "Could not record webhook event." }, { status: 500 });

  try {
    if (!eventType.startsWith("subscription.")) return NextResponse.json({ received: true, ignored: true });
    const customerId = data.customer_id || null;
    let userId = data.custom_data?.user_id || null;
    if (!userId && customerId) {
      const { data: existing } = await admin.from("billing_subscriptions").select("user_id")
        .eq("provider_customer_id", customerId).maybeSingle();
      userId = existing?.user_id || null;
    }
    if (!userId) throw new Error("Subscription event has no linked ZYVORYN user.");
    const item = Array.isArray(data.items) ? data.items[0] : null;
    const priceId = item?.price?.id || item?.price_id || null;
    const planKey = (priceId ? planFromPrice(priceId) : null) || data.custom_data?.plan_key || null;
    const statusMap: Record<string, string> = {
      active: "active", trialing: "trialing", past_due: "past_due", paused: "paused",
      canceled: "canceled", completed: "expired"
    };
    const status = statusMap[data.status] || (eventType === "subscription.canceled" ? "canceled" : "inactive");
    const period = data.current_billing_period || {};
    const amount = item?.price?.unit_price?.amount || null;
    const currency = item?.price?.unit_price?.currency_code || null;
    const update = {
      user_id: userId, provider: "paddle", provider_customer_id: customerId,
      provider_subscription_id: data.id, provider_price_id: priceId,
      plan_key: status === "canceled" || status === "expired" ? "free" : (planKey || "free"),
      status, currency_code: currency, unit_amount: amount ? Number(amount) : null,
      billing_interval: item?.price?.billing_cycle?.interval === "year" ? "year" : "month",
      current_period_starts_at: period.starts_at || null, current_period_ends_at: period.ends_at || null,
      trial_ends_at: data.next_billed_at && data.status === "trialing" ? data.next_billed_at : null,
      canceled_at: data.canceled_at || (status === "canceled" ? event.occurred_at : null),
      scheduled_change: data.scheduled_change || {}, last_event_at: event.occurred_at || new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    if (!planKey && status !== "canceled" && status !== "expired") throw new Error("Subscription price is not mapped to a ZYVORYN plan.");
    const { data: current } = await admin.from("billing_subscriptions").select("last_event_at").eq("user_id", userId).maybeSingle();
    if (current?.last_event_at && event.occurred_at && new Date(current.last_event_at).getTime() > new Date(event.occurred_at).getTime()) {
      return NextResponse.json({ received: true, stale: true });
    }
    const { error: upsertError } = await admin.from("billing_subscriptions").upsert(update, { onConflict: "user_id" });
    if (upsertError) throw upsertError;
    return NextResponse.json({ received: true });
  } catch (error) {
    await admin.from("billing_webhook_events").delete().eq("event_id", eventId);
    console.error("Paddle webhook processing failed", error);
    return NextResponse.json({ error: "Webhook processing failed; provider may retry." }, { status: 500 });
  }
}
