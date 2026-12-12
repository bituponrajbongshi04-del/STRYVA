import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const PRICE_ENV: Record<string, string> = {
  creator_plus_month: "PADDLE_PRICE_CREATOR_PLUS_MONTHLY",
  creator_plus_year: "PADDLE_PRICE_CREATOR_PLUS_YEARLY",
  creator_pro_month: "PADDLE_PRICE_CREATOR_PRO_MONTHLY",
  creator_pro_year: "PADDLE_PRICE_CREATOR_PRO_YEARLY",
  studio_month: "PADDLE_PRICE_STUDIO_MONTHLY",
  studio_year: "PADDLE_PRICE_STUDIO_YEARLY",
};

export async function POST(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in to choose a plan." }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const planKey = typeof body.planKey === "string" ? body.planKey : "";
    const interval = body.interval === "year" ? "year" : "month";
    if (!["creator_plus", "creator_pro", "studio"].includes(planKey)) {
      return NextResponse.json({ error: "Choose a valid paid plan." }, { status: 400 });
    }
    const envKey = PRICE_ENV[`${planKey}_${interval}`];
    const priceId = envKey ? process.env[envKey] : "";
    const apiKey = process.env.PADDLE_API_KEY;
    if (!priceId || !apiKey) {
      return NextResponse.json({ error: "Secure checkout is being configured. Your account has not been charged." }, { status: 503 });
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
