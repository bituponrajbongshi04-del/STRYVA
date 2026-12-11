import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const requestedUsername = request.nextUrl.searchParams.get("username");
    if (requestedUsername !== null) {
      const normalized = requestedUsername.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(normalized)) return NextResponse.json({ error: "Username must be 3–24 letters, numbers or underscores." }, { status: 400 });
      const { data: match, error: lookupError } = await supabase.from("profiles").select("id").ilike("username", normalized).maybeSingle();
      if (lookupError) return NextResponse.json({ error: "Could not check username availability." }, { status: 500 });
      return NextResponse.json({ available: !match || match.id === user.id }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
    }
    const { data, error } = await supabase.from("profiles").select("id,username,display_name,avatar_url,bio,created_at").eq("id", user.id).maybeSingle();
    if (error) return NextResponse.json({ error: "Could not load profile." }, { status: 500 });
    return NextResponse.json({ profile: data, user: { id: user.id, email: user.email, name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? null, avatar: user.user_metadata?.avatar_url ?? null } });
  } catch {
    return NextResponse.json({ error: "Identity service is not configured." }, { status: 503 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const body = await request.json();
    const username = typeof body.username === "string" && body.username.trim() ? body.username.trim().toLowerCase() : null;
    const display_name = typeof body.display_name === "string" ? body.display_name.trim().slice(0, 80) : "";
    const bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 280) : "";
    if (username && !/^[a-z0-9_]{3,24}$/.test(username)) return NextResponse.json({ error: "Username must be 3–24 letters, numbers or underscores." }, { status: 400 });
    const { data, error } = await supabase.from("profiles").upsert({ id: user.id, username, display_name, bio, avatar_url: user.user_metadata?.avatar_url ?? null, updated_at: new Date().toISOString() }).select("id,username,display_name,avatar_url,bio,created_at").single();
    if (error) return NextResponse.json({ error: error.code === "23505" ? "That username is already taken." : "Could not save profile." }, { status: error.code === "23505" ? 409 : 500 });
    return NextResponse.json({ profile: data }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ error: "Invalid profile request." }, { status: 400 });
  }
}
