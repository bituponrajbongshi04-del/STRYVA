import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
export async function GET(request: NextRequest) {
  try {
    const supabase = await getSupabaseServerClient();
    const next = request.nextUrl.searchParams.get("next");
    const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/";
    const redirectTo = new URL("/auth/callback?next=" + encodeURIComponent(safeNext), request.url).toString();
    const { data, error } = await supabase.auth.signInWithOAuth({ provider:"google", options:{ redirectTo, scopes:"openid email profile" } });
    if (error || !data.url) return NextResponse.redirect(new URL("/?auth=google_unavailable",request.url));
    const response=NextResponse.redirect(data.url);
    response.cookies.set("zyvoryn_oauth_started_at",String(Date.now()),{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/auth/callback",maxAge:600});
    return response;
  } catch { return NextResponse.redirect(new URL("/?auth=google_not_configured",request.url)); }
}