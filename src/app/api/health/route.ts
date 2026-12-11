import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
  const youtubeOAuthConfigured = Boolean(
    process.env.STRYVA_SITE_URL &&
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.YOUTUBE_TOKEN_ENCRYPTION_KEY,
  );

  return NextResponse.json(
    {
      name: "STRYVA",
      status: "operational",
      environment: process.env.VERCEL_ENV ?? process.env.NODE_ENV ?? "unknown",
      checks: {
        web: "ok",
        supabaseClient: supabaseConfigured ? "configured" : "not_configured",
        googleOAuth: "requires_provider_configuration",
        youtubeOAuth: youtubeOAuthConfigured ? "configured" : "requires_credentials",
        liveMedia: "provider_required",
      },
      timestamp: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}
