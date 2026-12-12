import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { createClient } from "@supabase/supabase-js";

const INR_PRICE_ENV: Record<string, string> = {
  creator_plus_month: "PADDLE_PRICE_CREATOR_PLUS_MONTHLY",
  creator_plus_year: "PADDLE_PRICE_CREATOR_PLUS_YEARLY",
  creator_pro_month: "PADDLE_PRICE_CREATOR_PRO_MONTHLY",
  creator_pro_year: "PADDLE_PRICE_CREATOR_PRO_YEARLY",
  studio_month: "PADDLE_PRICE_STUDIO_MONTHLY",
  studio_year: "PADDLE_PRICE_STUDIO_YEARLY",
};
const USD_PRICE_ENV: Record<string, string> = {
  creator_plus_month: "PADDLE_PRICE_CREATOR_PLUS_MONTHLY_USD",
  creator_plus_year: "PADDLE_PRICE_CREATOR_PLUS_YEARLY_USD",
  creator_pro_month: "PADDLE_PRICE_CREATOR_PRO_MONTHLY_USD",
  creator_pro_year: "PADDLE_PRICE_CREATOR_PRO_YEARLY_USD",
  studio_month: "PADDLE_PRICE_STUDIO_MONTHLY_USD",
  studio_year: "PADDLE_PRICE_STUDIO_YEARLY_USD",
};

export async function POST(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to choose a plan." }, { status: 401 });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) return NextResponse.json({ error: "Billing controls are not configured. No payment was taken." }, { status: 503 });
    const controlClient = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: controlRow, error: controlError } = await controlClient.from("platform_control").select("settings").eq("id", "global").single();
    if (controlError) return NextResponse.json({ error: "Payment availability could not be verified. Please try again later." }, { status: 503 });
    const platformSettings = controlRow?.settings || {};
    if (!platformSettings.payments?.enabled || platformSettings.lockdown?.enabled || platformSettings.maintenance?.enabled) {
      return NextResponse.json({ error: "Paid memberships are temporarily unavailable. Please try again later." }, { status: 503 });
    }
    const countryCode = (request.headers.get("x-vercel-ip-country") || "US").toUpperCase();
    const currencyCode = countryCode === "IN" ? "INR" : "USD";
    if (countryCode !== "IN" && !platformSettings.payments?.international_enabled) {
      return NextResponse.json({ error: "International checkout is temporarily unavailable in your region." }, { status: 403 });
    }
    if (platformSettings.payments?.countries?.[countryCode] === false) {
      return NextResponse.json({ error: "Checkout is not currently available in your country." }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const planKey = typeof body.planKey === "string" ? body.planKey : "";
    const interval = body.interval === "year" ? "year" : "month";
    if (!["creator_plus", "creator_pro", "studio"].includes(planKey)) {
      return NextResponse.json({ error: "Choose a valid paid plan." }, { status: 400 });
    }
    const priceKey = `${planKey}_${interval}`;
    const envKey = currencyCode === "INR" ? INR_PRICE_ENV[priceKey] : USD_PRICE_ENV[priceKey];
    const priceId = envKey ? process.env[envKey] : "";
    const apiKey = process.env.PADDLE_API_KEY;
    if (!priceId || !apiKey) {
      return NextResponse.json({ error: currencyCode === "INR" ? "INR checkout is not configured for this plan yet. Your account has not been charged." : "USD checkout is not configured for this plan yet. Your account has not been charged." }, { status: 503 });
    }

    const origin = request.nextUrl.origin;
    const baseUrl = process.env.PADDLE_ENVIRONMENT === "sandbox" ? "https://sandbox-api.paddle.com" : "https://api.paddle.com";
    const response = await fetch(`${baseUrl}/transactions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        items: [{ price_id: priceId, quantity: 1 }],
        custom_data: { user_id: user.id, plan_key: planKey, billing_interval: interval, app: "zyvoryn" },
        checkout: { url: `${origin}/?billing=return` }
      }),
      cache: "no-store"
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Paddle transaction create failed", response.status, payload.error?.code || "unknown");
      return NextResponse.json({ error: "Checkout could not be started. Please try again shortly." }, { status: 502 });
    }
    const checkoutUrl = payload.data?.checkout?.url;
    if (!checkoutUrl || typeof checkoutUrl !== "string" || !checkoutUrl.startsWith("https://")) {
      return NextResponse.json({ error: "The payment provider did not return a secure checkout link." }, { status: 502 });
    }
    return NextResponse.json({ checkoutUrl }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not start checkout." }, { status: 500 });
  }
}
