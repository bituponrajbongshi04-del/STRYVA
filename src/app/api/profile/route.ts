import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(_request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: { "Cache-Control": "private, no-store, max-age=0" } });
    const { data, error } = await supabase.from("profiles").select("id,display_name,avatar_url,bio,created_at").eq("id", user.id).maybeSingle();
    if (error) return NextResponse.json({ error: "Could not load profile." }, { status: 500, headers: { "Cache-Control": "private, no-store, max-age=0" } });
    return NextResponse.json({ profile: data, user: { id: user.id, email: user.email, name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? null, avatar: user.user_metadata?.avatar_url ?? user.user_metadata?.picture ?? data?.avatar_url ?? null } }, { headers: { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie" } });
  } catch {
    return NextResponse.json({ error: "Identity service is not configured." }, { status: 503, headers: { "Cache-Control": "private, no-store, max-age=0" } });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: { "Cache-Control": "private, no-store, max-age=0" } });
    const body = await request.json();
    const display_name = typeof body.display_name === "string" ? body.display_name.trim().slice(0, 80) : "";
    const bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 280) : "";
    const { data, error } = await supabase.from("profiles").upsert({ id: user.id, display_name, bio, avatar_url: user.user_metadata?.avatar_url ?? user.user_metadata?.picture ?? null, updated_at: new Date().toISOString() }).select("id,display_name,avatar_url,bio,created_at").single();
    if (error) return NextResponse.json({ error: "Could not save profile." }, { status: 500, headers: { "Cache-Control": "private, no-store, max-age=0" } });
    return NextResponse.json({ profile: data }, { headers: { "Cache-Control": "private, no-store, max-age=0", "Vary": "Cookie" } });
  } catch {
    return NextResponse.json({ error: "Invalid profile request." }, { status: 400, headers: { "Cache-Control": "private, no-store, max-age=0" } });
  }
}
