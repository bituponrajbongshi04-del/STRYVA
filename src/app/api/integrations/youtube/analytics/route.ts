import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { decryptSecret, encryptSecret } from "@/lib/youtube-crypto";
import { getSupabaseServiceClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie" };

function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: privateHeaders });
}

export async function GET() {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return json({ error: "Sign in required." }, 401);

    const admin = getSupabaseServiceClient();
    const { data: connection, error } = await admin.from("youtube_connections")
      .select("channel_id,channel_title,channel_handle,encrypted_access_token,encrypted_refresh_token,access_token_expires_at")
      .eq("user_id", user.id).maybeSingle();
    if (error) return json({ error: "Could not load the YouTube connection." }, 500);
    if (!connection) return json({ error: "Connect a YouTube channel first." }, 404);

    let accessToken = connection.encrypted_access_token ? decryptSecret(connection.encrypted_access_token) : "";
    const expiresAt = connection.access_token_expires_at ? new Date(connection.access_token_expires_at).getTime() : 0;
    if (!accessToken || !Number.isFinite(expiresAt) || expiresAt <= Date.now() + 90000) {
      if (!connection.encrypted_refresh_token || !process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
        return json({ error: "Reconnect YouTube to refresh channel access." }, 409);
      }
      const refreshResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID,
          client_secret: process.env.GOOGLE_CLIENT_SECRET,
          refresh_token: decryptSecret(connection.encrypted_refresh_token),
          grant_type: "refresh_token",
        }),
        cache: "no-store",
      });
      if (!refreshResponse.ok) return json({ error: "YouTube access expired. Reconnect your channel." }, 409);
      const refreshed = await refreshResponse.json() as { access_token?: string; expires_in?: number; refresh_token?: string };
      if (!refreshed.access_token) return json({ error: "Google did not refresh the YouTube access token." }, 502);
      accessToken = refreshed.access_token;
      const { error: updateError } = await admin.from("youtube_connections").update({
        encrypted_access_token: encryptSecret(accessToken),
        ...(refreshed.refresh_token ? { encrypted_refresh_token: encryptSecret(refreshed.refresh_token) } : {}),
        access_token_expires_at: new Date(Date.now() + Math.max(60, refreshed.expires_in ?? 3600) * 1000).toISOString(),
        updated_at: new Date().toISOString(),
      }).eq("user_id", user.id);
      if (updateError) return json({ error: "Could not update the encrypted YouTube session." }, 500);
    }

    const response = await fetch(
      "https://youtube.googleapis.com/youtube/v3/channels?part=statistics&id=" + encodeURIComponent(connection.channel_id),
      { headers: { Authorization: "Bearer " + accessToken }, cache: "no-store" },
    );
    if (!response.ok) return json({ error: "YouTube channel statistics are unavailable." }, 502);
    const payload = await response.json() as { items?: Array<{ statistics?: { viewCount?: string; subscriberCount?: string; videoCount?: string; hiddenSubscriberCount?: boolean } }> };
    const statistics = payload.items?.[0]?.statistics;
    if (!statistics) return json({ error: "YouTube did not return channel statistics." }, 404);
    return json({
      channel: { title: connection.channel_title, handle: connection.channel_handle },
      stats: {
        views: Number(statistics.viewCount ?? 0),
        subscribers: statistics.hiddenSubscriberCount ? null : Number(statistics.subscriberCount ?? 0),
        subscribersHidden: Boolean(statistics.hiddenSubscriberCount),
        videos: Number(statistics.videoCount ?? 0),
      },
      fetchedAt: new Date().toISOString(),
    });
  } catch {
    return json({ error: "Could not securely read YouTube channel statistics." }, 503);
  }
}
