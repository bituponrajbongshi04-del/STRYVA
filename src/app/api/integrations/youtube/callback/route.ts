import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { encryptSecret } from "@/lib/youtube-crypto";
import { getSupabaseServiceClient } from "@/lib/supabase/admin";
import { recordSecurityEvent } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const siteUrl = process.env.STRYVA_SITE_URL || new URL(request.url).origin;
  const finish = (status: string) => {
    const response = NextResponse.redirect(new URL("/?integration=" + encodeURIComponent(status), siteUrl));
    response.cookies.set("stryva_yt_state", "", { path: "/api/integrations/youtube", maxAge: 0 });
    response.cookies.set("stryva_yt_verifier", "", { path: "/api/integrations/youtube", maxAge: 0 });
    response.cookies.set("stryva_yt_mode", "", { path: "/api/integrations/youtube", maxAge: 0 });
    return response;
  };

  const supabase = await getSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return finish("youtube_signin_required");

  const providerError = request.nextUrl.searchParams.get("error");
  if (providerError) return finish("youtube_cancelled");
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const savedState = request.cookies.get("stryva_yt_state")?.value;
  const verifier = request.cookies.get("stryva_yt_verifier")?.value;
  const liveMode = request.cookies.get("stryva_yt_mode")?.value === "live";
  if (!code || !state || !savedState || state !== savedState || !verifier) {
    await recordSecurityEvent(request, { severity: "warning", eventType: "youtube_oauth_state_mismatch", actorId: user.id });
    return finish("youtube_state_error");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) return finish("youtube_not_configured");

  try {
    const redirectUri = new URL("/api/integrations/youtube/callback", siteUrl).toString();
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        code_verifier: verifier,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
      }),
      cache: "no-store",
    });
    if (!tokenResponse.ok) return finish("youtube_token_exchange_failed");
    const tokens = await tokenResponse.json() as { access_token?: string; refresh_token?: string; expires_in?: number; scope?: string };
    if (!tokens.access_token) return finish("youtube_token_missing");

    const channelResponse = await fetch("https://youtube.googleapis.com/youtube/v3/channels?part=snippet&mine=true", {
      headers: { Authorization: "Bearer " + tokens.access_token },
      cache: "no-store",
    });
    if (!channelResponse.ok) return finish("youtube_channel_lookup_failed");
    const channelPayload = await channelResponse.json() as { items?: Array<{ id?: string; snippet?: { title?: string; customUrl?: string; thumbnails?: { default?: { url?: string }; medium?: { url?: string } } } }> };
    const channel = channelPayload.items?.[0];
    if (!channel?.id) return finish("youtube_channel_not_found");

    const admin = getSupabaseServiceClient();
    const { data: existing } = await admin.from("youtube_connections").select("encrypted_refresh_token,channel_id").eq("user_id", user.id).maybeSingle();
    const encryptedRefresh = tokens.refresh_token ? encryptSecret(tokens.refresh_token) : existing?.channel_id === channel.id ? existing.encrypted_refresh_token : null;
    if (!encryptedRefresh) return finish("youtube_refresh_token_missing");
    const { error: saveError } = await admin.from("youtube_connections").upsert({
      user_id: user.id,
      channel_id: channel.id,
      channel_title: channel.snippet?.title ?? "",
      channel_handle: channel.snippet?.customUrl ?? null,
      channel_thumbnail_url: channel.snippet?.thumbnails?.medium?.url ?? channel.snippet?.thumbnails?.default?.url ?? null,
      granted_scopes: (tokens.scope ?? (liveMode ? "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.force-ssl" : "https://www.googleapis.com/auth/youtube.readonly")).split(" ").filter(Boolean),
      encrypted_access_token: encryptSecret(tokens.access_token),
      encrypted_refresh_token: encryptedRefresh,
      access_token_expires_at: new Date(Date.now() + Math.max(60, tokens.expires_in ?? 3600) * 1000).toISOString(),
      connected_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      last_synced_at: new Date().toISOString(),
    }, { onConflict: "user_id" });
    if (saveError) return finish("youtube_save_failed");
    return finish(liveMode ? "youtube_live_authorized" : "youtube_connected");
  } catch {
    return finish("youtube_connection_failed");
  }
}
