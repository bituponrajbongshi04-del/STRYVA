import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { decryptSecret, encryptSecret } from "@/lib/youtube-crypto";
import { getSupabaseServiceClient } from "@/lib/supabase/admin";
import { enforceRateLimit } from "@/lib/security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" };
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers });

async function ownerToken(userId: string) {
  const admin = getSupabaseServiceClient();
  const { data: connection, error } = await admin.from("youtube_connections")
    .select("encrypted_access_token,encrypted_refresh_token,access_token_expires_at,granted_scopes")
    .eq("user_id", userId).maybeSingle();
  if (error || !connection) throw new Error("Connect your YouTube channel first.");
  const scopes = Array.isArray(connection.granted_scopes) ? connection.granted_scopes as string[] : [];
  if (!scopes.includes("https://www.googleapis.com/auth/youtube.force-ssl") &&
      !scopes.includes("https://www.googleapis.com/auth/youtube")) {
    throw new Error("Enable YouTube Live permissions before using live chat.");
  }
  let token = connection.encrypted_access_token ? decryptSecret(connection.encrypted_access_token) : "";
  const expiry = connection.access_token_expires_at ? new Date(connection.access_token_expires_at).getTime() : 0;
  if (!token || !Number.isFinite(expiry) || expiry <= Date.now() + 90000) {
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
    const refreshed = await response.json() as { access_token?: string; expires_in?: number; refresh_token?: string };
    if (!refreshed.access_token) throw new Error("Google did not refresh YouTube access.");
    token = refreshed.access_token;
    const { error: updateError } = await admin.from("youtube_connections").update({
      encrypted_access_token: encryptSecret(token),
      ...(refreshed.refresh_token ? { encrypted_refresh_token: encryptSecret(refreshed.refresh_token) } : {}),
      access_token_expires_at: new Date(Date.now() + Math.max(60, refreshed.expires_in ?? 3600) * 1000).toISOString(),
      updated_at: new Date().toISOString(),
    }).eq("user_id", userId);
    if (updateError) throw new Error("Could not securely update the YouTube session.");
  }
  return token;
}

async function activeChatId(token: string) {
  const response = await fetch("https://youtube.googleapis.com/youtube/v3/liveBroadcasts?part=snippet,status&broadcastStatus=active&mine=true&maxResults=10", {
    headers: { Authorization: "Bearer " + token }, cache: "no-store",
  });
  const payload = await response.json().catch(() => ({})) as {
    error?: { message?: string };
    items?: Array<{ id?: string; snippet?: { liveChatId?: string; title?: string }; status?: { lifeCycleStatus?: string } }>;
  };
  if (!response.ok) throw new Error(payload.error?.message || "Could not read active YouTube broadcasts.");
  const active = payload.items?.find(item => item.snippet?.liveChatId);
  if (!active?.snippet?.liveChatId) throw new Error("No active YouTube live chat is available. Start sending your stream first.");
  return { liveChatId: active.snippet.liveChatId, broadcastTitle: active.snippet.title ?? "Live broadcast" };
}

export async function GET() {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return json({ error: "Sign in to STRYVA first." }, 401);
    const token = await ownerToken(user.id);
    const chat = await activeChatId(token);
    const response = await fetch(
      "https://youtube.googleapis.com/youtube/v3/liveChat/messages?liveChatId=" + encodeURIComponent(chat.liveChatId) + "&part=id,snippet,authorDetails&maxResults=100",
      { headers: { Authorization: "Bearer " + token }, cache: "no-store" },
    );
    const payload = await response.json().catch(() => ({})) as {
      error?: { message?: string };
      items?: Array<{ id?: string; snippet?: { displayMessage?: string; publishedAt?: string; type?: string }; authorDetails?: { displayName?: string; isChatOwner?: boolean; isChatModerator?: boolean } }>;
      pollingIntervalMillis?: number;
    };
    if (!response.ok) throw new Error(payload.error?.message || "Could not load YouTube live chat.");
    const messages = (payload.items ?? []).filter(item => item.snippet?.displayMessage).map(item => ({
      id: item.id,
      author: item.authorDetails?.displayName ?? "Viewer",
      message: item.snippet?.displayMessage ?? "",
      publishedAt: item.snippet?.publishedAt ?? null,
      isOwner: Boolean(item.authorDetails?.isChatOwner),
      isModerator: Boolean(item.authorDetails?.isChatModerator),
    }));
    return json({ title: chat.broadcastTitle, messages, pollingIntervalMillis: payload.pollingIntervalMillis ?? 5000 });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Live chat is unavailable." }, 400);
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return json({ error: "Sign in to STRYVA first." }, 401);
    if (!(await enforceRateLimit(request, "youtube_live_chat_send", 6, 10))) return json({ error: "Please slow down before sending another live chat message." }, 429);
    const body = await request.json().catch(() => ({})) as { message?: unknown };
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message || message.length > 200) return json({ error: "Live chat messages must contain 1–200 characters." }, 400);
    const token = await ownerToken(user.id);
    const chat = await activeChatId(token);
    const response = await fetch("https://youtube.googleapis.com/youtube/v3/liveChat/messages?part=snippet", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ snippet: { liveChatId: chat.liveChatId, type: "textMessageEvent", textMessageDetails: { messageText: message } } }),
      cache: "no-store",
    });
    const payload = await response.json().catch(() => ({})) as { id?: string; error?: { message?: string } };
    if (!response.ok) throw new Error(payload.error?.message || "YouTube did not send the chat message.");
    return json({ sent: true, messageId: payload.id, message, broadcastTitle: chat.broadcastTitle }, 201);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Could not send the live chat message." }, 400);
  }
}
