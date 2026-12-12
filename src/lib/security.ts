import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Security service is not configured.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function requestIdentity(request: NextRequest) {
  // Only trust the platform-provided client IP header when deployed behind Vercel.
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip")?.trim()
    || "unknown";
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY || "unavailable";
  const ipHash = createHmac("sha256", secret).update(ip).digest("hex");
  return { ipHash, userAgent: (request.headers.get("user-agent") || "").slice(0, 300) };
}

export async function recordSecurityEvent(
  request: NextRequest,
  event: { severity: "info" | "warning" | "critical"; eventType: string; actorId?: string | null; details?: Record<string, unknown> },
) {
  try {
    const admin = serviceClient();
    const identity = requestIdentity(request);
    await admin.from("security_events").insert({
      severity: event.severity,
      event_type: event.eventType.slice(0, 100),
      actor_id: event.actorId || null,
      ip_hash: identity.ipHash,
      user_agent: identity.userAgent,
      request_path: request.nextUrl.pathname.slice(0, 300),
      details: event.details || {},
    });
  } catch {
    // Security telemetry must never expose secrets or break a user-facing flow.
    // Critical write paths separately fail closed through enforceRateLimit().
  }
}

export async function enforceRateLimit(
  request: NextRequest,
  bucket: string,
  limit: number,
  windowSeconds: number,
) {
  const admin = serviceClient();
  const identity = requestIdentity(request);
  const { data, error } = await admin.rpc("security_consume_rate_limit", {
    p_bucket: bucket,
    p_key_hash: identity.ipHash,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error("Security rate limiter is unavailable.");
  if (data !== true) {
    await recordSecurityEvent(request, {
      severity: "warning",
      eventType: "rate_limit_exceeded",
      details: { bucket },
    });
    return false;
  }
  return true;
}
