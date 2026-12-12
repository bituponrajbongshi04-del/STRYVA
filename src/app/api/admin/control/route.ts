import { NextResponse, type NextRequest } from "next/server";
import { requireOwnerAdmin } from "@/lib/admin";
import { recordSecurityEvent } from "@/lib/security";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" };

export async function GET() {
  const auth = await requireOwnerAdmin();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const { data, error } = await auth.admin.from("platform_control").select("settings,updated_at").eq("id", "global").single();
  if (error) return NextResponse.json({ error: "Could not load platform controls." }, { status: 500, headers: noStore });
  return NextResponse.json({ settings: data.settings, updatedAt: data.updated_at }, { headers: noStore });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireOwnerAdmin();
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !body.settings || typeof body.settings !== "object") {
    return NextResponse.json({ error: "Invalid settings payload." }, { status: 400, headers: noStore });
  }
  const { data: current, error: readError } = await auth.admin.from("platform_control").select("settings").eq("id", "global").single();
  if (readError) return NextResponse.json({ error: "Could not read current settings." }, { status: 500, headers: noStore });
  const currentSettings = current.settings || {};
  const incoming = body.settings;
  const next = {
    ...currentSettings,
    maintenance: {
      enabled: typeof incoming.maintenance?.enabled === "boolean" ? incoming.maintenance.enabled : Boolean(currentSettings.maintenance?.enabled),
      message: typeof incoming.maintenance?.message === "string" ? incoming.maintenance.message.trim().slice(0, 240) : currentSettings.maintenance?.message
    },
    payments: {
      ...currentSettings.payments,
      enabled: typeof incoming.payments?.enabled === "boolean" ? incoming.payments.enabled : Boolean(currentSettings.payments?.enabled),
      international_enabled: typeof incoming.payments?.international_enabled === "boolean" ? incoming.payments.international_enabled : Boolean(currentSettings.payments?.international_enabled),
      countries: incoming.payments?.countries && typeof incoming.payments.countries === "object" ? incoming.payments.countries : (currentSettings.payments?.countries || {})
    },
    signups: { enabled: typeof incoming.signups?.enabled === "boolean" ? incoming.signups.enabled : currentSettings.signups?.enabled !== false },
    lockdown: {
      enabled: typeof incoming.lockdown?.enabled === "boolean" ? incoming.lockdown.enabled : Boolean(currentSettings.lockdown?.enabled),
      reason: typeof incoming.lockdown?.reason === "string" ? incoming.lockdown.reason.trim().slice(0, 240) : (currentSettings.lockdown?.reason || "")
    },
    plans: currentSettings.plans || {}
  };
  const { error } = await auth.admin.from("platform_control").update({ settings: next, updated_at: new Date().toISOString(), updated_by: auth.user.id }).eq("id", "global");
  if (error) return NextResponse.json({ error: "Could not save platform controls." }, { status: 500, headers: noStore });
  await auth.admin.from("platform_control_audit").insert({ actor_id: auth.user.id, action: "platform_settings_updated", summary: { maintenance: next.maintenance.enabled, payments: next.payments.enabled, international: next.payments.international_enabled, signups: next.signups.enabled, lockdown: next.lockdown.enabled } });
  await recordSecurityEvent(request, { severity: next.lockdown.enabled ? "critical" : "info", eventType: next.lockdown.enabled ? "owner_enabled_emergency_lockdown" : "owner_platform_controls_updated", actorId: auth.user.id, details: { maintenance: next.maintenance.enabled, lockdown: next.lockdown.enabled, signups: next.signups.enabled, payments: next.payments.enabled } });
  return NextResponse.json({ ok: true, settings: next }, { headers: noStore });
}
