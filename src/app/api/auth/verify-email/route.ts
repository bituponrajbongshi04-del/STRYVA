import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { enforceRateLimit } from "@/lib/security";

export async function POST(request: NextRequest) {
  try {
    if (!(await enforceRateLimit(request, "auth_verify_email", 8, 900))) {
      return NextResponse.json({ error: "Too many verification attempts. Please wait and try again." }, { status: 429, headers: { "Retry-After": "900", "Cache-Control": "no-store" } });
    }
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const token = typeof body.token === "string" ? body.token.trim().replace(/\s/g, "") : "";
    if (!email || !token) return NextResponse.json({ error: "Enter the email address and verification code." }, { status: 400 });
    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: "signup" });
    if (error || !data.user) return NextResponse.json({ error: error?.message || "The verification code is invalid or expired." }, { status: 400 });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store", "Vary": "Cookie" } });
  } catch {
    return NextResponse.json({ error: "Email verification could not be completed. Please request a new code." }, { status: 400 });
  }
}
