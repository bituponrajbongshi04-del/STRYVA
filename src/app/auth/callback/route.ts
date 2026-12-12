import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = request.nextUrl.searchParams.get("next");
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/";
  const startedAt = Number(request.cookies.get("zyvoryn_oauth_started_at")?.value || 0);
  const clearMarker = (response: NextResponse) => {
    response.cookies.set("zyvoryn_oauth_started_at", "", { path: "/auth/callback", maxAge: 0 });
    return response;
  };

  if (code) {
    try {
      const supabase = await getSupabaseServerClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const { data: { user } } = await supabase.auth.getUser();
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
        if (user && url && serviceKey && startedAt > 0) {
          const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
          const { data: control } = await admin.from("platform_control").select("settings").eq("id", "global").maybeSingle();
          const createdAt = user.created_at ? new Date(user.created_at).getTime() : 0;
          const accountCreatedDuringThisOAuth = createdAt > 0 && createdAt >= startedAt - 60_000;
          if (accountCreatedDuringThisOAuth && control?.settings?.signups?.enabled === false) {
            await supabase.auth.signOut();
            return clearMarker(NextResponse.redirect(new URL("/?auth=signups_paused", request.url)));
          }
        }
        return clearMarker(NextResponse.redirect(new URL(safeNext, request.url)));
      }
    } catch {
      // Configuration errors are handled by the safe error redirect below.
    }
  }

  return clearMarker(NextResponse.redirect(new URL("/?auth=callback_error", request.url)));
}
