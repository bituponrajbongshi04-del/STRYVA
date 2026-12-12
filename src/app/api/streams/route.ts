import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const privateHeaders = { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie" };
function privateJson(body: unknown, init?: ResponseInit | number) {
  const options = typeof init === "number" ? { status: init } : init ?? {};
  const headers = new Headers(privateHeaders);
  if (options.headers) new Headers(options.headers).forEach((value, key) => headers.set(key, value));
  return NextResponse.json(body, { ...options, headers });
}

async function signedIn() {
  const supabase = await getSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return { supabase, user: error ? null : user };
}

export async function GET() {
  try {
    const { supabase, user } = await signedIn();
    if (!user) return privateJson({ error: "Sign in required." }, 401);
    const { data, error } = await supabase.from("streams").select("id,title,description,status,visibility,scheduled_for,started_at,ended_at,created_at,updated_at,youtube_broadcast_id,youtube_watch_url,youtube_broadcast_status").eq("owner_id", user.id).order("created_at", { ascending: false }).limit(100);
    if (error) return privateJson({ error: "Could not load streams." }, 500);
    return privateJson({ streams: data });
  } catch {
    return privateJson({ error: "Streaming workspace is not configured." }, 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user } = await signedIn();
    if (!user) return privateJson({ error: "Sign in required." }, { status: 401 });
    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    const description = typeof body.description === "string" ? body.description.trim().slice(0, 2000) : "";
    const visibility = ["public", "unlisted", "private"].includes(body.visibility) ? body.visibility : "public";
    const scheduledFor = typeof body.scheduled_for === "string" && body.scheduled_for ? new Date(body.scheduled_for) : null;
    if (title.length < 3) return privateJson({ error: "Stream title must be at least 3 characters." }, 400);
    if (scheduledFor && (Number.isNaN(scheduledFor.getTime()) || scheduledFor.getTime() <= Date.now())) return privateJson({ error: "Choose a valid future date and time." }, 400);
    const { data, error } = await supabase.from("streams").insert({ owner_id: user.id, title, description, visibility, scheduled_for: scheduledFor?.toISOString() ?? null, status: scheduledFor ? "scheduled" : "draft" }).select("id,title,description,status,visibility,scheduled_for,started_at,ended_at,created_at,updated_at,youtube_broadcast_id,youtube_watch_url,youtube_broadcast_status").single();
    if (error) return privateJson({ error: "Could not create stream." }, 500);
    return privateJson({ stream: data }, 201);
  } catch {
    return privateJson({ error: "Invalid stream request." }, 400);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { supabase, user } = await signedIn();
    if (!user) return privateJson({ error: "Sign in required." }, { status: 401 });
    const body = await request.json();
    const id = typeof body.id === "string" ? body.id : "";
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    const description = typeof body.description === "string" ? body.description.trim().slice(0, 2000) : "";
    const visibility = ["public", "unlisted", "private"].includes(body.visibility) ? body.visibility : "private";
    const hasSchedule = Object.prototype.hasOwnProperty.call(body, "scheduled_for");
    const scheduledFor = typeof body.scheduled_for === "string" && body.scheduled_for ? new Date(body.scheduled_for) : null;
    if (!id || title.length < 3) return privateJson({ error: "A valid stream and title are required." }, 400);
    if (hasSchedule && scheduledFor && (Number.isNaN(scheduledFor.getTime()) || scheduledFor.getTime() <= Date.now())) return privateJson({ error: "Choose a valid future date and time." }, { status: 400 });
    const update = { title, description, visibility, ...(hasSchedule ? { scheduled_for: scheduledFor?.toISOString() ?? null, status: scheduledFor ? "scheduled" : "draft" } : {}), updated_at: new Date().toISOString() };
    const { data, error } = await supabase.from("streams").update(update).eq("id", id).eq("owner_id", user.id).in("status", ["draft", "scheduled"]).select("id,title,description,status,visibility,scheduled_for,started_at,ended_at,created_at,updated_at,youtube_broadcast_id,youtube_watch_url,youtube_broadcast_status").maybeSingle();
    if (error) return privateJson({ error: "Could not update stream." }, 500);
    if (!data) return privateJson({ error: "Stream not found, or it is no longer editable." }, 404);
    return privateJson({ stream: data });
  } catch {
    return privateJson({ error: "Invalid stream request." }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { supabase, user } = await signedIn();
    if (!user) return privateJson({ error: "Sign in required." }, { status: 401 });
    const id = request.nextUrl.searchParams.get("id");
    if (!id) return privateJson({ error: "Stream ID is required." }, 400);
    const { data, error } = await supabase.from("streams").delete().eq("id", id).eq("owner_id", user.id).in("status", ["draft", "scheduled"]).select("id").maybeSingle();
    if (error) return privateJson({ error: "Could not delete stream." }, 500);
    if (!data) return privateJson({ error: "Stream not found, or it is already live/ended and cannot be deleted here." }, 404);
    return privateJson({ success: true });
  } catch {
    return privateJson({ error: "Invalid delete request." }, 400);
  }
}
