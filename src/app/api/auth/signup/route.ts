import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { enforceRateLimit } from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    if (!(await enforceRateLimit(request, "auth_signup", 5, 900))) {
      return NextResponse.json({ error: "Too many signup attempts. Please wait and try again." }, { status: 429, headers: { "Retry-After": "900", "Cache-Control": "no-store" } });
    }
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    if (password.length < 8) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) return NextResponse.json({ error: "Account creation is temporarily unavailable. Please try again later." }, { status: 503 });

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: control, error: controlError } = await admin.from("platform_control").select("settings").eq("id", "global").maybeSingle();
    if (controlError) return NextResponse.json({ error: "We could not verify account availability. Please retry shortly." }, { status: 503 });
    if (control?.settings?.signups?.enabled === false) return NextResponse.json({ error: "New account creation is temporarily paused." }, { status: 403 });

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: new URL("/auth/callback", request.url).toString() },
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    if (!data.user) return NextResponse.json({ error: "Account could not be created. Please try again." }, { status: 400 });
    return NextResponse.json({ ok: true, needsEmailVerification: !data.session }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not start account creation. Check your connection and try again." }, { status: 400 });
  }
}
