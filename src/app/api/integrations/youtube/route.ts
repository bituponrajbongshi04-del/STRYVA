import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { decryptSecret } from "@/lib/youtube-crypto";
import { getSupabaseServiceClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const privateHeaders = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie" };

export async function GET() {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: privateHeaders });
    const admin = getSupabaseServiceClient();
    const { data, error } = await admin.from("youtube_connections")
      .select("channel_id,channel_title,channel_handle,channel_thumbnail_url,connected_at,last_synced_at,granted_scopes")
      .eq("user_id", user.id).maybeSingle();
    if (error) return NextResponse.json({ error: "Could not load YouTube connection." }, { status: 500, headers: privateHeaders });
    return NextResponse.json({
      connected: !!data,
      connection: data ? {
        channelId: data.channel_id,
        channelTitle: data.channel_title,
        channelHandle: data.channel_handle,
        channelThumbnailUrl: data.channel_thumbnail_url,
        connectedAt: data.connected_at,
        lastSyncedAt: data.last_synced_at,
        liveEnabled: Array.isArray(data.granted_scopes) && (data.granted_scopes.includes("https://www.googleapis.com/auth/youtube.force-ssl") || data.granted_scopes.includes("https://www.googleapis.com/auth/youtube")),
      } : null,
    }, { headers: privateHeaders });
  } catch {
    return NextResponse.json({ error: "YouTube connection service is unavailable." }, { status: 503, headers: privateHeaders });
  }
}

export async function DELETE(_request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: privateHeaders });
    const admin = getSupabaseServiceClient();
    const { data: existing } = await admin.from("youtube_connections")
      .select("encrypted_refresh_token,encrypted_access_token")
      .eq("user_id", user.id).maybeSingle();
    let revocationRequested = false;
    const encrypted = existing?.encrypted_refresh_token || existing?.encrypted_access_token;
    if (encrypted) {
      try {
        const token = decryptSecret(encrypted);
        const revoke = await fetch("https://oauth2.googleapis.com/revoke", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ token }),
          cache: "no-store",
        });
        revocationRequested = revoke.ok;
      } catch {
        revocationRequested = false;
      }
    }
    const { error } = await admin.from("youtube_connections").delete().eq("user_id", user.id);
    if (error) return NextResponse.json({ error: "Could not disconnect YouTube." }, { status: 500, headers: privateHeaders });
    return NextResponse.json({ success: true, revocationRequested }, { headers: privateHeaders });
  } catch {
    return NextResponse.json({ error: "YouTube disconnect failed." }, { status: 503, headers: privateHeaders });
  }
}
