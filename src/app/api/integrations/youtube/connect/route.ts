import { createHash, randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { enforceRateLimit } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
  if (!(await enforceRateLimit(request, "youtube_oauth_start", 10, 900))) {
    return NextResponse.json({ error: "Too many connection attempts. Please wait and try again." }, { status: 429, headers: { "Retry-After": "900", "Cache-Control": "no-store" } });
  }
  } catch {
    return NextResponse.json({ error: "Security checks are temporarily unavailable. Please retry shortly." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  const supabase = await getSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  const siteUrl = process.env.STRYVA_SITE_URL || new URL(request.url).origin;
  if (error || !user) return NextResponse.redirect(new URL("/?auth=signin_required", siteUrl));

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return NextResponse.redirect(new URL("/?integration=youtube_not_configured", siteUrl));

  // Live-control permission is requested only after a separate, explicit user action.
  const liveMode = request.nextUrl.searchParams.get("mode") === "live";
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const redirectUri = new URL("/api/integrations/youtube/callback", siteUrl).toString();
  const authorization = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorization.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: liveMode
      ? "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.force-ssl"
      : "https://www.googleapis.com/auth/youtube.readonly",
    access_type: "offline",
    include_granted_scopes: "true",
    prompt: "consent",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  }).toString();

  const response = NextResponse.redirect(authorization);
  const cookieOptions = { httpOnly: true, secure: siteUrl.startsWith("https://"), sameSite: "lax" as const, path: "/api/integrations/youtube", maxAge: 600 };
  response.cookies.set("stryva_yt_state", state, cookieOptions);
  response.cookies.set("stryva_yt_verifier", verifier, cookieOptions);
  response.cookies.set("stryva_yt_mode", liveMode ? "live" : "readonly", cookieOptions);
  return response;
}
