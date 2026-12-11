import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { decryptSecret, encryptSecret } from "@/lib/youtube-crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });

type TokenResponse = { access_token?: string; expires_in?: number; refresh_token?: string };
type YouTubeError = { error?: { message?: string; errors?: Array<{ reason?: string }> } };

async function getAccessToken(supabase: Awaited<ReturnType<typeof getSupabaseServerClient>>, userId: string) {
  const { data: connection, error } = await supabase.from("youtube_connections")
    .select("channel_id,encrypted_access_token,encrypted_refresh_token,access_token_expires_at,granted_scopes")
    .eq("user_id", userId).maybeSingle();
  if (error || !connection) throw new Error("Connect your YouTube channel first.");
  const scopes = Array.isArray(connection.granted_scopes) ? connection.granted_scopes as string[] : [];
  if (!scopes.includes("https://www.googleapis.com/auth/youtube.force-ssl") &&
      !scopes.includes("https://www.googleapis.com/auth/youtube")) {
    throw new Error("Enable YouTube Live permissions from Integrations before creating a broadcast.");
  }

  let accessToken = connection.encrypted_access_token ? decryptSecret(connection.encrypted_access_token) : "";
  const expiry = connection.access_token_expires_at ? new Date(connection.access_token_expires_at).getTime() : 0;
  if (!accessToken || !Number.isFinite(expiry) || expiry <= Date.now() + 90000) {
    if (!connection.encrypted_refresh_token || !process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      throw new Error("Reconnect YouTube Live permissions to continue.");
    }
    const response = await fetch("https://oauth2.googleapis.com/token", {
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
    if (!response.ok) throw new Error("YouTube access expired. Reconnect your channel.");
    const refreshed = await response.json() as TokenResponse;
    if (!refreshed.access_token) throw new Error("Google did not refresh YouTube access.");
    accessToken = refreshed.access_token;
    const { error: updateError } = await supabase.from("youtube_connections").update({
      encrypted_access_token: encryptSecret(accessToken),
      ...(refreshed.refresh_token ? { encrypted_refresh_token: encryptSecret(refreshed.refresh_token) } : {}),
      access_token_expires_at: new Date(Date.now() + Math.max(60, refreshed.expires_in ?? 3600) * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    }).eq("user_id", userId);
    if (updateError) throw new Error("Could not securely update the YouTube session.");
  }
  return { accessToken, channelId: connection.channel_id as string };
}

async function youtubeRequest(url: string, accessToken: string, init?: RequestInit) {
  const requestHeaders = new Headers(init?.headers);
  requestHeaders.set("Authorization", "Bearer " + accessToken);
  const response = await fetch(url, { ...init, headers: requestHeaders, cache: "no-store" });
  const payload = await response.json().catch(() => ({})) as YouTubeError & Record<string, any>;
  if (!response.ok) {
    const reason = payload.error?.errors?.[0]?.reason;
    if (reason === "livePermissionBlocked") throw new Error("This YouTube channel is not currently allowed to go live. Check YouTube live-streaming eligibility.");
    if (reason === "insufficientLivePermissions") throw new Error("YouTube denied live-broadcast permission. Re-authorize the Live permission.");
    throw new Error(payload.error?.message || "YouTube could not create the live broadcast.");
  }
  return payload;
}

export async function POST(request: Request) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return json({ error: "Sign in to STRYVA first." }, 401);

    const body = await request.json().catch(() => ({})) as { title?: unknown; description?: unknown; visibility?: unknown; resolution?: unknown; frameRate?: unknown };
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const visibility = body.visibility === "private" || body.visibility === "unlisted" ? body.visibility : "public";
    const resolution = body.resolution === "1080p" || body.resolution === "720p" ? body.resolution : "720p";
    const frameRate = body.frameRate === "60fps" && resolution === "1080p" ? "60fps" : "30fps";
    if (title.length < 3 || title.length > 100) return json({ error: "Stream title must be between 3 and 100 characters." }, 400);
    if (description.length > 5000) return json({ error: "Stream description is too long." }, 400);

    const { accessToken } = await getAccessToken(supabase, user.id);
    const startTime = new Date(Date.now() + 2 * 60 * 1000).toISOString();

    const broadcast = await youtubeRequest(
      "https://youtube.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status,contentDetails",
      accessToken,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        snippet: { title, description, scheduledStartTime: startTime },
        status: { privacyStatus: visibility, selfDeclaredMadeForKids: false },
        contentDetails: { enableAutoStart: false, enableAutoStop: false, enableDvr: true, recordFromStart: true },
      }) },
    );
    const broadcastId = broadcast.id as string | undefined;
    if (!broadcastId) throw new Error("YouTube did not return a broadcast ID.");

    let stream: Record<string, any>;
    try {
      stream = await youtubeRequest(
        "https://youtube.googleapis.com/youtube/v3/liveStreams?part=snippet,cdn,contentDetails",
        accessToken,
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
          snippet: { title: title + " · STRYVA" },
          cdn: { ingestionType: "rtmp", resolution, frameRate },
          contentDetails: { isReusable: false },
        }) },
      );
      if (!stream.id) throw new Error("YouTube did not return a stream ID.");
      await youtubeRequest(
        "https://youtube.googleapis.com/youtube/v3/liveBroadcasts/bind?id=" + encodeURIComponent(broadcastId) + "&streamId=" + encodeURIComponent(stream.id) + "&part=id,snippet,contentDetails,status",
        accessToken,
        { method: "POST" },
      );
    } catch (error) {
      await fetch("https://youtube.googleapis.com/youtube/v3/liveBroadcasts?id=" + encodeURIComponent(broadcastId), {
        method: "DELETE", headers: { Authorization: "Bearer " + accessToken }, cache: "no-store",
      }).catch(() => undefined);
      throw error;
    }

    const ingest = stream.cdn?.ingestionInfo ?? {};
    const ingestionUrl = ingest.rtmpsIngestionAddress || ingest.ingestionAddress;
    const streamName = ingest.streamName;
    if (!ingestionUrl || !streamName) throw new Error("YouTube created the stream but did not return its RTMPS connection details.");

    // The stream key is returned only to the authenticated owner, never stored in STRYVA's database.
    return json({
      broadcastId,
      streamId: stream.id,
      title,
      visibility,
      scheduledStartTime: startTime,
      watchUrl: "https://www.youtube.com/watch?v=" + broadcastId,
      ingest: { protocol: ingest.rtmpsIngestionAddress ? "RTMPS" : "RTMP", url: ingestionUrl, streamName },
      status: "created",
      note: "YouTube event created. Video is not live until a compatible encoder connects and YouTube confirms the stream.",
    }, 201);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not create a YouTube live session." }, 400);
  }
}
