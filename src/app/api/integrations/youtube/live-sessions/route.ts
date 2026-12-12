import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { decryptSecret, encryptSecret } from "@/lib/youtube-crypto";
import { getSupabaseServiceClient } from "@/lib/supabase/admin";
import { enforceRateLimit } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });

type TokenResponse = { access_token?: string; expires_in?: number; refresh_token?: string };
type YouTubeError = { error?: { message?: string; errors?: Array<{ reason?: string }> } };

async function getAccessToken(supabase: Awaited<ReturnType<typeof getSupabaseServerClient>>, userId: string) {
  const admin = getSupabaseServiceClient();
  const { data: connection, error } = await admin.from("youtube_connections")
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
    const { error: updateError } = await admin.from("youtube_connections").update({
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

export async function GET() {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return json({ error: "Sign in to STRYVA first." }, 401);
    const { accessToken } = await getAccessToken(supabase, user.id);
    const result = await youtubeRequest(
      "https://youtube.googleapis.com/youtube/v3/liveBroadcasts?part=id,snippet,status,contentDetails&mine=true&maxResults=50",
      accessToken,
    );
    await getSupabaseServiceClient().from("youtube_connections").update({ last_synced_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("user_id", user.id);
    const broadcasts = (result.items ?? []).map((item: Record<string, any>) => ({
      broadcastId: item.id,
      title: item.snippet?.title ?? "Untitled broadcast",
      scheduledStartTime: item.snippet?.scheduledStartTime ?? null,
      actualStartTime: item.snippet?.actualStartTime ?? null,
      actualEndTime: item.snippet?.actualEndTime ?? null,
      privacyStatus: item.status?.privacyStatus ?? "private",
      lifeCycleStatus: item.status?.lifeCycleStatus ?? "created",
      watchUrl: "https://www.youtube.com/watch?v=" + item.id,
    }));
    for (const item of broadcasts) {
      const status = item.lifeCycleStatus === "live" ? "live" : item.lifeCycleStatus === "complete" || item.lifeCycleStatus === "revoked" ? "ended" : "scheduled";
      await supabase.from("streams").update({
        status,
        youtube_broadcast_status: item.lifeCycleStatus,
        ...(item.actualStartTime ? { started_at: item.actualStartTime } : {}),
        ...(item.actualEndTime ? { ended_at: item.actualEndTime } : {}),
        updated_at: new Date().toISOString(),
      }).eq("owner_id", user.id).eq("youtube_broadcast_id", item.broadcastId);
    }
    const { data: linked, error } = await supabase.from("streams")
      .select("id,title,status,scheduled_for,youtube_broadcast_id,youtube_watch_url,youtube_broadcast_status")
      .eq("owner_id", user.id).not("youtube_broadcast_id", "is", null)
      .order("scheduled_for", { ascending: true }).limit(100);
    if (error) return json({ error: "Could not reconcile STRYVA schedules." }, 500);
    return json({ broadcasts, linkedStreams: linked ?? [], syncedAt: new Date().toISOString() });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not sync YouTube broadcasts." }, 400);
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return json({ error: "Sign in to STRYVA first." }, 401);
    if (!(await enforceRateLimit(request, "youtube_broadcast_create", 4, 60))) return json({ error: "Too many broadcast creation attempts. Please wait before trying again." }, 429);

    const body = await request.json().catch(() => ({})) as { title?: unknown; description?: unknown; visibility?: unknown; resolution?: unknown; frameRate?: unknown; localStreamId?: unknown };
    const localStreamId = typeof body.localStreamId === "string" ? body.localStreamId : "";
    let localStream: Record<string, any> | null = null;
    if (localStreamId) {
      const { data, error } = await supabase.from("streams")
        .select("id,title,description,visibility,status,scheduled_for,youtube_broadcast_id")
        .eq("id", localStreamId).eq("owner_id", user.id).maybeSingle();
      if (error || !data) return json({ error: "The selected STRYVA schedule could not be found." }, 404);
      if (data.status !== "scheduled" || !data.scheduled_for) return json({ error: "Choose a saved future schedule before creating its YouTube event." }, 400);
      if (data.youtube_broadcast_id) return json({ error: "This STRYVA schedule is already linked to a YouTube event. Use Sync YouTube to refresh its status." }, 409);
      if (new Date(data.scheduled_for).getTime() <= Date.now() + 60_000) return json({ error: "YouTube needs at least one minute of lead time. Update the STRYVA schedule to a later time." }, 400);
      localStream = data;
    }
    const title = (localStream?.title ?? (typeof body.title === "string" ? body.title.trim() : "")).trim();
    const description = (localStream?.description ?? (typeof body.description === "string" ? body.description.trim() : "")).trim();
    const visibility = localStream?.visibility ?? (body.visibility === "private" || body.visibility === "unlisted" ? body.visibility : "public");
    const resolution = body.resolution === "1080p" || body.resolution === "720p" ? body.resolution : "720p";
    const frameRate = body.frameRate === "60fps" && resolution === "1080p" ? "60fps" : "30fps";
    if (title.length < 3 || title.length > 100) return json({ error: "Stream title must be between 3 and 100 characters." }, 400);
    if (description.length > 5000) return json({ error: "Stream description is too long." }, 400);

    const { accessToken } = await getAccessToken(supabase, user.id);
    const startTime = localStream ? new Date(localStream.scheduled_for).toISOString() : new Date(Date.now() + 2 * 60 * 1000).toISOString();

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

    if (localStream) {
      const { error: linkError } = await supabase.from("streams").update({
        youtube_broadcast_id: broadcastId,
        youtube_stream_id: stream.id,
        youtube_watch_url: "https://www.youtube.com/watch?v=" + broadcastId,
        youtube_broadcast_status: "created",
        updated_at: new Date().toISOString(),
      }).eq("id", localStream.id).eq("owner_id", user.id);
      if (linkError) {
        await fetch("https://youtube.googleapis.com/youtube/v3/liveBroadcasts?id=" + encodeURIComponent(broadcastId), {
          method: "DELETE", headers: { Authorization: "Bearer " + accessToken }, cache: "no-store",
        }).catch(() => undefined);
        throw new Error("YouTube event was created but STRYVA could not link it. The event was cancelled to avoid an unsynced duplicate. Please retry.");
      }
    }

    // The stream key is returned only to the authenticated owner, never stored in STRYVA's database.
    return json({
      broadcastId,
      streamId: stream.id,
      localStreamId: localStream?.id ?? null,
      title,
      visibility,
      scheduledStartTime: startTime,
      watchUrl: "https://www.youtube.com/watch?v=" + broadcastId,
      ingest: { protocol: ingest.rtmpsIngestionAddress ? "RTMPS" : "RTMP", url: ingestionUrl, streamName },
      status: "created",
      note: localStream ? "YouTube event created for the saved STRYVA schedule. Both now share the same scheduled start time." : "YouTube event created. Video is not live until a compatible encoder connects and YouTube confirms the stream.",
    }, 201);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not create a YouTube live session." }, 400);
  }
}
