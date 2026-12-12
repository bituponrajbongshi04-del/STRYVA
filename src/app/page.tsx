"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity, ArrowUpRight, AudioLines, BarChart3, Bell, Bolt, CalendarDays,
  Check, ChevronDown, CircleHelp, Clapperboard, ExternalLink, Gauge, LayoutDashboard,
  LifeBuoy, Link2, LogOut, Menu, MonitorPlay, Plus, Radio, Search, Settings2,
  ShieldCheck, Sparkles, Trash2, Users, Video, Youtube, X, RefreshCw, Copy,
  CircleUserRound, LockKeyhole, Mail, WandSparkles, Clock3, Pencil, CreditCard
} from "lucide-react";

declare global {
  interface Window {
    ZyvorynNative?: {
      isAvailable: () => boolean;
      startScreenStream: (endpoint: string, quality: string, fps: string) => void;
      stopScreenStream: () => void;
      openFloatingControls: () => void;
    };
  }
}

type Stream = {
  id: string; title: string; description: string; status: string; visibility: string;
  scheduled_for: string | null; created_at: string; youtube_broadcast_id?: string | null; youtube_watch_url?: string | null; youtube_broadcast_status?: string | null;
};
type Profile = { display_name: string | null; bio: string; avatar_url: string | null };
type YouTubeConnection = { channelId: string; channelTitle: string; channelHandle: string | null; channelThumbnailUrl: string | null; connectedAt: string; lastSyncedAt: string | null; liveEnabled: boolean };
type YouTubeAnalytics = { views: number; subscribers: number | null; subscribersHidden: boolean; videos: number };
type YouTubeLiveSession = { broadcastId: string; streamId: string; localStreamId?: string | null; title: string; visibility: string; watchUrl: string; ingest: { protocol: string; url: string; streamName: string }; status: string; note: string };
type YouTubeBroadcast = { broadcastId: string; title: string; scheduledStartTime: string | null; actualStartTime: string | null; actualEndTime: string | null; privacyStatus: string; lifeCycleStatus: string; watchUrl: string };
type User = { id: string; email?: string; name?: string | null; avatar?: string | null };
type BillingSubscription = { plan_key: string; status: string; currency_code?: string | null; unit_amount?: number | null; billing_interval?: string | null; current_period_ends_at?: string | null };

function AccountAvatar({ src, initials, className = "avatar" }: { src?: string | null; initials: string; className?: string }) {
  return <div className={className}><span>{initials}</span>{src && <img src={src} alt="Google account profile" referrerPolicy="no-referrer" onError={event => { event.currentTarget.style.display = "none"; }} />}</div>;
}
type Section = "Overview" | "Live studio" | "Stream manager" | "Destinations" | "Analytics" | "Audience" | "Creator tools" | "Schedule" | "Integrations" | "Preferences" | "Plans & billing" | "Help centre";

const nav = [
  { label: "WORKSPACE", items: [["Overview", LayoutDashboard], ["Live studio", Clapperboard], ["Stream manager", Radio], ["Destinations", MonitorPlay]] },
  { label: "GROW", items: [["Analytics", BarChart3], ["Audience", Users], ["Creator tools", Sparkles], ["Schedule", CalendarDays]] },
  { label: "SETTINGS", items: [["Integrations", Link2], ["Preferences", Settings2], ["Plans & billing", CreditCard], ["Help centre", LifeBuoy]] },
] as const;

async function readJson(response: Response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

export default function Home() {
  const [active, setActive] = useState<Section>("Overview");
  const [mobile, setMobile] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [youtubeConnection, setYoutubeConnection] = useState<YouTubeConnection | null>(null);
  const [youtubeAnalytics, setYoutubeAnalytics] = useState<YouTubeAnalytics | null>(null);
  const [streams, setStreams] = useState<Stream[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingStreamId, setEditingStreamId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [scheduledFor, setScheduledFor] = useState("");
  const [toolTopic, setToolTopic] = useState("");
  const [generated, setGenerated] = useState("");
  const [profileName, setProfileName] = useState("");
  const [bio, setBio] = useState("");
  const [liveTitle, setLiveTitle] = useState("ZYVORYN Live");
  const [liveVisibility, setLiveVisibility] = useState("unlisted");
  const [liveSession, setLiveSession] = useState<YouTubeLiveSession | null>(null);
  const [creatingLive, setCreatingLive] = useState(false);
  const [youtubeBroadcasts, setYoutubeBroadcasts] = useState<YouTubeBroadcast[]>([]);
  const [syncingYouTube, setSyncingYouTube] = useState(false);
  const [billingSubscription, setBillingSubscription] = useState<BillingSubscription>({ plan_key: "free", status: "inactive" });
  const [billingInterval, setBillingInterval] = useState<"month" | "year">("month");
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingPortalBusy, setBillingPortalBusy] = useState(false);
  const [nativeAndroidApp, setNativeAndroidApp] = useState(false);
  const [billingRegion, setBillingRegion] = useState<{ countryCode: string; currency: "INR" | "USD"; loading: boolean }>({ countryCode: "US", currency: "USD", loading: true });

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/profile", { cache: "no-store" });
      if (res.status === 401) { setUser(null); setProfile(null); setYoutubeConnection(null); setYoutubeAnalytics(null); setStreams([]); setBillingSubscription({ plan_key: "free", status: "inactive" }); return; }
      const data = await readJson(res);
      setUser(data.user);
      setProfile(data.profile);
      setProfileName(data.profile?.display_name ?? data.user?.name ?? "");
      setBio(data.profile?.bio ?? "");
      const streamData = await readJson(await fetch("/api/streams", { cache: "no-store" }));
      setStreams(streamData.streams ?? []);
      try { const billing = await fetch("/api/billing/summary", { cache: "no-store" }); if (billing.ok) { const billingData = await billing.json(); setBillingSubscription(billingData.subscription || { plan_key: "free", status: "inactive" }); } } catch { setBillingSubscription({ plan_key: "free", status: "inactive" }); }
      try {
        const connectionResponse = await fetch("/api/integrations/youtube", { cache: "no-store" });
        if (connectionResponse.ok) {
          const connectionData = await connectionResponse.json();
          const connection = connectionData.connection ?? null;
          setYoutubeConnection(connection);
          if (connection) {
            const analyticsResponse = await fetch("/api/integrations/youtube/analytics", { cache: "no-store" });
            if (analyticsResponse.ok) {
              const analyticsData = await analyticsResponse.json();
              setYoutubeAnalytics(analyticsData.stats ?? null);
            } else setYoutubeAnalytics(null);
          } else setYoutubeAnalytics(null);
        } else { setYoutubeConnection(null); setYoutubeAnalytics(null); }
      } catch { setYoutubeConnection(null); setYoutubeAnalytics(null); }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your workspace.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { void loadWorkspace(); }, [loadWorkspace]);
  useEffect(() => { setNativeAndroidApp(Boolean(window.ZyvorynNative?.isAvailable?.())); }, []);
  useEffect(() => {
    let alive = true;
    fetch("/api/billing/region", { cache: "no-store" })
      .then(response => response.ok ? response.json() : Promise.reject(new Error("Region lookup unavailable")))
      .then(data => { if (alive) setBillingRegion({ countryCode: data.countryCode || "US", currency: data.currency === "INR" ? "INR" : "USD", loading: false }); })
      .catch(() => { if (alive) setBillingRegion({ countryCode: "US", currency: "USD", loading: false }); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authStatus = params.get("auth");
    const integrationStatus = params.get("integration");
    const authMessages: Record<string, string> = {
      google_unavailable: "Google sign-in is not available yet. Check the ZYVORYN Google provider configuration.",
      google_not_configured: "ZYVORYN identity settings are missing. Please contact the administrator.",
      signups_paused: "New account creation is temporarily paused. Please try again later.",
      callback_error: "Google sign-in could not be completed. Try again after checking the OAuth redirect settings.",
      signin_required: "Sign in to ZYVORYN before connecting a destination.",
    };
    const integrationMessages: Record<string, string> = {
      youtube_connected: "YouTube channel connected. Its handle has been saved to your private account.",
      youtube_live_authorized: "YouTube Live permission enabled. ZYVORYN can now prepare a broadcast for this channel.",
      youtube_not_configured: "YouTube connection needs the ZYVORYN Google OAuth settings. Follow the setup guide.",
      youtube_cancelled: "YouTube connection was cancelled. No channel was linked.",
      youtube_state_error: "YouTube authorization could not be verified. Please try connecting again.",
      youtube_token_exchange_failed: "Google could not complete the YouTube authorization. Check OAuth settings and try again.",
      youtube_token_missing: "Google did not return an access token. Please reconnect YouTube.",
      youtube_refresh_token_missing: "Google did not issue a refresh token. Remove ZYVORYN from your Google Account permissions, then connect YouTube again.",
      youtube_channel_lookup_failed: "Could not read your YouTube channel. Check that the YouTube Data API is enabled.",
      youtube_channel_not_found: "No YouTube channel was found on the Google account you authorized.",
      youtube_save_failed: "Your YouTube channel was found, but ZYVORYN could not save the connection securely. Check server encryption settings.",
      youtube_connection_failed: "YouTube connection failed. Check ZYVORYN's server-side OAuth and encryption settings.",
      youtube_signin_required: "Your ZYVORYN session expired. Sign in again before connecting YouTube.",
    };
    if (authStatus && authMessages[authStatus]) setError(authMessages[authStatus]);
    if (integrationStatus === "youtube_connected") setNotice(integrationMessages[integrationStatus]);
    else if (integrationStatus && integrationMessages[integrationStatus]) setError(integrationMessages[integrationStatus]);
    if (integrationStatus) void loadWorkspace();
    if (authStatus || integrationStatus) {
      params.delete("auth");
      params.delete("integration");
      const query = params.toString();
      window.history.replaceState({}, "", window.location.pathname + (query ? `?${query}` : ""));
    }
  }, [loadWorkspace]);

  const openCreateStream = () => {
    setEditingStreamId(null); setTitle(""); setDescription(""); setVisibility("public"); setScheduledFor(""); setError(""); setShowCreate(true);
  };

  const openEditStream = (stream: Stream) => {
    if (stream.status !== "draft" && stream.status !== "scheduled") { setError("Only draft or scheduled streams can be edited."); return; }
    setEditingStreamId(stream.id); setTitle(stream.title); setDescription(stream.description); setVisibility(stream.visibility);
    setScheduledFor(stream.scheduled_for ? new Date(new Date(stream.scheduled_for).getTime() - new Date(stream.scheduled_for).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");
    setError(""); setShowCreate(true);
  };

  const closeStreamModal = () => { if (busy) return; setShowCreate(false); setEditingStreamId(null); };

  const createStream = async () => {
    if (title.trim().length < 3) { setError("Add a stream title with at least 3 characters."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const editing = Boolean(editingStreamId);
      const payload = { id: editingStreamId, title, description, visibility, scheduled_for: scheduledFor ? new Date(scheduledFor).toISOString() : null };
      const data = await readJson(await fetch("/api/streams", { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }));
      setStreams(items => editing ? items.map(item => item.id === editingStreamId ? data.stream : item) : [data.stream, ...items]);
      setTitle(""); setDescription(""); setVisibility("public"); setScheduledFor(""); setEditingStreamId(null); setShowCreate(false);
      setNotice(editing ? "Stream details saved." : "Stream draft created and saved to your account.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save stream."); }
    finally { setBusy(false); }
  };

  const editStream = (stream: Stream) => openEditStream(stream);

  const deleteStream = async (id: string) => {
    if (!window.confirm("Delete this stream draft? This cannot be undone.")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await readJson(await fetch("/api/streams?id=" + encodeURIComponent(id), { method: "DELETE" }));
      setStreams((items) => items.filter((stream) => stream.id !== id));
      setNotice("Stream draft deleted.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not delete stream."); }
    finally { setBusy(false); }
  };

  const saveProfile = async () => {
    setBusy(true); setError(""); setNotice("");
    try {
      const data = await readJson(await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ display_name: profileName, bio }) }));
      setProfile(data.profile); setNotice("Private account profile saved.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save profile."); }
    finally { setBusy(false); }
  };

  const signOut = async () => {
    setBusy(true);
    try {
      const { getSupabaseBrowserClient } = await import("@/lib/supabase/client");
      const { error: signOutError } = await getSupabaseBrowserClient().auth.signOut();
      if (signOutError) throw signOutError;
      setUser(null); setProfile(null); setYoutubeConnection(null); setYoutubeAnalytics(null); setStreams([]); setActive("Overview"); setNotice("You have signed out.");
    } catch (e) { setError(e instanceof Error ? e.message : "Sign out failed."); }
    finally { setBusy(false); }
  };

  const disconnectYouTube = async () => {
    if (!window.confirm("Disconnect this YouTube channel from ZYVORYN?")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const data = await readJson(await fetch("/api/integrations/youtube", { method: "DELETE" }));
      setYoutubeConnection(null); setYoutubeAnalytics(null);
      setNotice(data.revocationRequested ? "YouTube disconnected and Google access revocation requested." : "YouTube disconnected from ZYVORYN. If needed, remove its access from your Google Account permissions.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not disconnect YouTube.");
    } finally { setBusy(false); }
  };

  const syncYouTubeSchedules = async () => {
    setSyncingYouTube(true); setError(""); setNotice("");
    try {
      const data = await readJson(await fetch("/api/integrations/youtube/live-sessions", { cache: "no-store" }));
      setYoutubeBroadcasts(data.broadcasts ?? []);
      await loadWorkspace();
      setNotice("YouTube broadcasts synced with ZYVORYN. Linked schedule statuses are now refreshed.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sync YouTube schedules. Check YouTube Live permission.");
    } finally { setSyncingYouTube(false); }
  };

  const createYouTubeEventForSchedule = async (stream: Stream) => {
    if (!stream.scheduled_for) { setError("Set a date and time for this ZYVORYN schedule first."); return; }
    setCreatingLive(true); setError(""); setNotice(""); setLiveSession(null);
    try {
      const data = await readJson(await fetch("/api/integrations/youtube/live-sessions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ localStreamId: stream.id, resolution: "720p", frameRate: "30fps" }),
      }));
      setLiveSession(data as YouTubeLiveSession);
      await loadWorkspace();
      setNotice("YouTube event created and linked to this ZYVORYN schedule. Copy the RTMPS destination now; the stream key is not stored.");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create the matching YouTube event."); }
    finally { setCreatingLive(false); }
  };

  const createYouTubeLiveSession = async () => {
    if (!user) { setError("Sign in to ZYVORYN before creating a YouTube broadcast."); return; }
    if (!youtubeConnection?.liveEnabled) { setError("Enable YouTube Live permission in Integrations first."); return; }
    if (liveTitle.trim().length < 3) { setError("Add a stream title with at least 3 characters."); return; }
    setCreatingLive(true); setError(""); setNotice(""); setLiveSession(null);
    try {
      const data = await readJson(await fetch("/api/integrations/youtube/live-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: liveTitle.trim(), visibility: liveVisibility, resolution: "720p", frameRate: "30fps" }),
      }));
      setLiveSession(data as YouTubeLiveSession);
      setNotice("YouTube event created. Copy the secure RTMPS destination into the ZYVORYN Android app.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the YouTube live event.");
    } finally { setCreatingLive(false); }
  };

  const copyLiveDestination = async () => {
    if (!liveSession) return;
    const fullUrl = liveSession.ingest.url.replace(/\/$/, "") + "/" + liveSession.ingest.streamName;
    try { await navigator.clipboard.writeText(fullUrl); setNotice("RTMPS destination copied. Keep the stream key private."); }
    catch { setError("Clipboard access is unavailable. Do not share the stream key publicly."); }
  };

  const stats = useMemo(() => ({
    total: streams.length,
    drafts: streams.filter((s) => s.status === "draft").length,
    scheduled: streams.filter((s) => s.status === "scheduled").length,
    live: streams.filter((s) => s.status === "live").length,
  }), [streams]);

  const generateCreatorCopy = () => {
    const subject = toolTopic.trim() || "my next live stream";
    setGenerated(`Join me for ${subject}! We're going live on ZYVORYN. Bring your questions, say hello in chat, and be part of the moment. Follow the channel so you don't miss the next stream.

#LiveStream #ZYVORYN #CreatorCommunity`);
  };


  const openBillingPortal = async () => {
    setBillingPortalBusy(true); setError("");
    try {
      const response = await fetch("/api/billing/portal", { method: "POST" });
      const data = await readJson(response);
      if (!data.portalUrl) throw new Error("Billing portal link was not returned.");
      window.location.assign(data.portalUrl);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not open billing portal."); }
    finally { setBillingPortalBusy(false); }
  };

  const startBillingCheckout = async (planKey: string) => {
    if (!user) { setError("Sign in before choosing a membership."); return; }
    setBillingBusy(true); setError("");
    try {
      const response = await fetch("/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planKey, interval: billingInterval }) });
      const data = await readJson(response);
      if (!data.checkoutUrl) throw new Error("Secure checkout link was not returned.");
      window.location.assign(data.checkoutUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start secure checkout.");
    } finally { setBillingBusy(false); }
  };

  const copyGenerated = async () => {
    try { await navigator.clipboard.writeText(generated); setNotice("Creator copy copied to clipboard."); }
    catch { setError("Clipboard access is unavailable in this browser."); }
  };

  const displayName = profile?.display_name || user?.name || user?.email?.split("@")[0] || "Creator";
  const initials = displayName.slice(0, 2).toUpperCase();

  return <main className="shell">
    <aside className={mobile ? "sidebar open" : "sidebar"}>
      <div className="brand"><img className="brand-mark-image" src="/zyvoryn-original.svg" alt="ZYVORYN logo" /><div><b>ZYVORYN</b><small>CREATOR NETWORK</small></div><button className="mobile-close" onClick={() => setMobile(false)}><X size={18}/></button></div>
      <div className="workspace-switch"><AccountAvatar src={profile?.avatar_url || user?.avatar} initials={initials} /><div className="workspace-identity"><b>{user ? displayName : "My workspace"}</b><small>{user ? user.email : "Preview workspace"}</small></div><ChevronDown size={15}/></div>
      <nav>{nav.map(group => <section key={group.label}><p className="nav-label">{group.label}</p>{group.items.map(([label, Icon]) => <button key={label} onClick={() => { setActive(label as Section); setMobile(false); setError(""); }} className={active === label ? "nav-item selected" : "nav-item"}><Icon size={17}/><span>{label}</span>{label === "Live studio" && <i className="tiny-dot"/>}</button>)}</section>)}</nav>
      <div className="sidebar-bottom">
        <div className="plan-card"><div className="plan-icon"><Sparkles size={16}/></div><b>Your creator space</b><p>Connect your channels and build your streaming workflow.</p><button onClick={() => setActive("Integrations")}>Set up integrations <ArrowUpRight size={14}/></button></div>
        <button className="nav-item" onClick={() => setActive("Help centre")}><CircleHelp size={17}/>Help & support</button>
        <div className="profile"><AccountAvatar src={profile?.avatar_url || user?.avatar} initials={initials} className="avatar profile-avatar" /><div className="profile-identity"><b>{user ? displayName : "Guest creator"}</b><small>{user ? user.email : "Sign in to save work"}</small>{user && <em><i/> Google account</em>}</div>{user ? <button className="mini-icon" onClick={signOut} title="Sign out"><LogOut size={16}/></button> : <button className="mini-icon" onClick={() => window.location.assign("/login")} title="Log in"><ArrowUpRight size={16}/></button>}</div>
      </div>
    </aside>
    {mobile && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobile(false)}/>}

    <section className="main">
      <header className="topbar"><button className="menu-btn" onClick={() => setMobile(true)} aria-label="Open navigation" aria-expanded={mobile}><Menu/></button><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-actions"><button className="icon-btn" onClick={() => setActive("Stream manager")} title="Find streams"><Search size={18}/></button><button className="icon-btn" onClick={() => setNotice("You\'re all caught up.")} title="Notifications"><Bell size={18}/></button>{user ? <button className="top-avatar" onClick={() => setActive("Preferences")} title={user.email || "Signed-in account"}><AccountAvatar src={profile?.avatar_url || user?.avatar} initials={initials} className="avatar top-account-avatar" /></button> : <div className="auth-top-actions"><a className="signin-top" href="/login">Log in</a><a className="signup-top" href="/signup">Create account <ArrowUpRight size={13}/></a></div>}</div></header>
      <div className="content">
        {error && <div className="notice error"><X size={15}/>{error}<button onClick={() => setError("")}><X size={14}/></button></div>}
        {notice && <div className="notice success"><Check size={15}/>{notice}<button onClick={() => setNotice("")}><X size={14}/></button></div>}
        {active === "Overview" && <>
          <div className="welcome-row"><div><div className="eyebrow"><span className="pulse"/> CREATOR WORKSPACE <span className="eyebrow-line"/></div><h1>{user ? `Welcome back, ${displayName.split(" ")[0]}.` : "Your next stream starts here."}</h1><p className="subtitle">Create stream drafts, connect YouTube, check readiness and manage your creator tools — all in one clear workspace.</p></div><button className="primary-btn" onClick={() => setActive("Live studio")}><Radio size={16}/> Open live studio <ArrowUpRight size={16}/></button></div>
          <div className="hero"><div className="hero-copy"><div className="hero-tag"><Sparkles size={14}/> THE CREATOR CONTROL ROOM</div><h2>Make every moment<br/><em>count.</em></h2><p>One focused workspace for your streams, channels and creator growth. Your audience is waiting.</p><button className="hero-btn" onClick={() => setActive(user ? "Stream manager" : "Integrations")}>{user ? "Manage your streams" : "Connect your account"} <ArrowUpRight size={16}/></button><div className="hero-foot"><ShieldCheck size={14}/> Your channels. Your control. Always.</div></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="hero-brand-lockup"><img src="/zyvoryn-original.svg" alt="ZYVORYN brand mark"/><b>ZYVORYN</b><small>STREAM BEYOND LIMITS</small></div><div className="float-card live-card"><span className="live-dot"/> READY WHEN YOU ARE</div><div className="art-caption">ZYVORYN / 001</div></div></div>
          <div className="stat-grid"><div className="stat-card"><span>YOUR STREAMS</span><b>{loading ? "—" : stats.total}</b><small>Saved in your workspace</small></div><div className="stat-card"><span>DRAFTS</span><b>{loading ? "—" : stats.drafts}</b><small>Ready for preparation</small></div><div className="stat-card"><span>SCHEDULED</span><b>{loading ? "—" : stats.scheduled}</b><small>Upcoming broadcasts</small></div><div className="stat-card"><span>LIVE NOW</span><b>{loading ? "—" : stats.live}</b><small>Provider-confirmed status only</small></div></div>
          <div className="section-heading"><div><h3>Your workspace</h3><p>Pick up where your next stream begins.</p></div><button className="text-btn" onClick={() => setActive("Integrations")}>View setup <ArrowUpRight size={15}/></button></div>
          <div className="quick-grid"><button className="quick-card" onClick={() => setActive("Live studio")}><div className="quick-icon purple"><Video size={20}/></div><div><b>Live studio</b><p>Prepare your scene and stream settings.</p></div><ArrowUpRight className="card-arrow" size={17}/></button><button className="quick-card" onClick={() => setActive("Destinations")}><div className="quick-icon red"><Youtube size={20}/></div><div><b>Channel connections</b><p>Connect where your audience watches.</p></div><ArrowUpRight className="card-arrow" size={17}/></button><button className="quick-card" onClick={() => setActive("Creator tools")}><div className="quick-icon blue"><Bolt size={20}/></div><div><b>Creator toolkit</b><p>Practical tools for your workflow.</p></div><ArrowUpRight className="card-arrow" size={17}/></button></div>
          <div className="lower-grid"><div className="panel setup-panel"><div className="panel-title"><div><h3>Workspace setup</h3><p>A few essentials before your first broadcast.</p></div><span className="status-pill">{user ? "ACCOUNT CONNECTED" : "SIGN IN FIRST"}</span></div><div className="setup-row"><div className="setup-number">01</div><div><b>Connect your Google account</b><small>Basic identity sign-in. Gmail and YouTube require separate permission.</small></div><button onClick={() => setActive("Integrations")}>Configure <ArrowUpRight size={14}/></button></div><div className="setup-row"><div className="setup-number">02</div><div><b>Create your first stream</b><small>Save a stream draft to your private workspace.</small></div><button onClick={() => setActive("Stream manager")}>Create <ArrowUpRight size={14}/></button></div><div className="setup-row"><div className="setup-number">03</div><div><b>Review broadcast readiness</b><small>Real device and provider checks are still required.</small></div><button onClick={() => setActive("Live studio")}>Open studio <ArrowUpRight size={14}/></button></div></div>
          <div className="panel status-panel"><div className="panel-title"><div><h3>System status</h3><p>Platform readiness at a glance.</p></div><span className="status-live"><i/> PRE-LAUNCH</span></div><div className="status-visual"><div className="status-ring"><Gauge size={28}/></div><div><b>{loading ? "Checking workspace…" : "Workspace initialized"}</b><small>{user ? "Your account session is active." : "Sign in to unlock saved creator tools."}</small></div></div><div className="status-line"><span>Web workspace</span><b className="green">READY</b></div><div className="status-line"><span>Identity session</span><b className={user ? "green" : "muted"}>{user ? "CONNECTED" : "GUEST"}</b></div><div className="status-line"><span>Live media transport</span><b className="muted">NOT CONFIGURED</b></div></div></div>
        </>}

        {active === "Stream manager" && <><PageHeading eyebrow="YOUR CONTENT" title="Stream manager" subtitle="Create and manage your saved broadcast drafts." action={<button className="primary-btn" onClick={openCreateStream}><Plus size={16}/> New stream</button>}/>{!user ? <SignInPrompt/> : <><div className="panel stream-panel"><div className="panel-title"><div><h3>Your broadcasts</h3><p>{streams.length} saved stream{streams.length === 1 ? "" : "s"}</p></div><button className="text-btn" onClick={loadWorkspace}><RefreshCw size={14}/> Refresh</button></div>{loading ? <EmptyState text="Loading your streams…"/> : streams.length === 0 ? <EmptyState text="No streams yet. Create your first broadcast draft."/> : <div className="stream-list">{streams.map(stream => <div className="stream-item" key={stream.id}><div className="stream-symbol"><Radio size={19}/></div><div className="stream-details"><b>{stream.title}</b><small>{stream.description || "No description"} · {new Date(stream.created_at).toLocaleDateString()}</small></div><span className="stream-status">{stream.status.toUpperCase()}</span><span className="visibility">{stream.visibility}</span><button className="mini-icon" onClick={() => editStream(stream)} disabled={busy || (stream.status !== "draft" && stream.status !== "scheduled")} title="Edit stream"><Pencil size={15}/></button><button className="mini-icon danger" onClick={() => deleteStream(stream.id)} disabled={busy || (stream.status !== "draft" && stream.status !== "scheduled")} title="Delete draft"><Trash2 size={16}/></button></div>)}</div>}</div></>}</>}

        {active === "Live studio" && <><PageHeading eyebrow="BROADCAST WORKSPACE" title="Live studio" subtitle="Prepare your broadcast and create a real YouTube event."/><div className="studio-grid"><CaptureStudio watermark={!(billingSubscription.status === "active" || billingSubscription.status === "trialing") || billingSubscription.plan_key === "free"}/><div className="panel"><div className="panel-title"><div><h3>Pre-flight checklist</h3><p>Real readiness checks, not simulated status.</p></div></div><ChecklistItem title="Creator account" detail={user ? "Signed in" : "Sign in to continue"} done={!!user}/><ChecklistItem title="Stream draft" detail={streams.length ? streams.length + " saved" : "Create a stream first"} done={streams.length > 0}/><ChecklistItem title="Browser camera preview" detail="Local device capture only" done={false}/><ChecklistItem title="YouTube channel" detail={youtubeConnection ? (youtubeConnection.channelHandle || youtubeConnection.channelTitle) : "Connect your YouTube channel"} done={!!youtubeConnection}/><ChecklistItem title="YouTube Live permission" detail={youtubeConnection?.liveEnabled ? "Live event creation enabled" : "Enable separately in Integrations"} done={!!youtubeConnection?.liveEnabled}/><button className="primary-btn full-btn" onClick={() => setActive("Stream manager")}>Manage stream drafts <ArrowUpRight size={15}/></button></div></div><div className="panel live-session-panel"><div className="panel-title"><div><h3>Create a YouTube live event</h3><p>Creates a real YouTube broadcast and private RTMPS destination for your encoder.</p></div><span className={youtubeConnection?.liveEnabled ? "connected-pill" : "pending-pill"}>{youtubeConnection?.liveEnabled ? "LIVE PERMISSION ON" : "PERMISSION NEEDED"}</span></div><label className="field-label">Broadcast title</label><input className="text-input" value={liveTitle} onChange={e => setLiveTitle(e.target.value)} maxLength={100} placeholder="Your stream title"/><label className="field-label">Visibility</label><select className="text-input" value={liveVisibility} onChange={e => setLiveVisibility(e.target.value)}><option value="unlisted">Unlisted (recommended for testing)</option><option value="private">Private</option><option value="public">Public</option></select><button className="primary-btn" onClick={createYouTubeLiveSession} disabled={creatingLive || !user || !youtubeConnection?.liveEnabled}>{creatingLive ? "Creating YouTube event…" : "Create YouTube live event"} <ArrowUpRight size={15}/></button>{liveSession && <div className="generated-copy"><b>{liveSession.title} · {liveSession.visibility}</b><p>{liveSession.note}</p><button className="secondary-btn" onClick={copyLiveDestination}><Copy size={14}/> Copy full {liveSession.ingest.protocol} destination</button>{nativeAndroidApp && <><button className="primary-btn" onClick={() => {
  const destination = liveSession.ingest.url.replace(/\\/$/, "") + "/" + liveSession.ingest.streamName;
  window.ZyvorynNative?.startScreenStream(destination, "720p", "30 FPS");
  setNotice("Android will ask you to approve screen sharing. The stream starts only after you approve.");
}}><MonitorPlay size={15}/> Start screen stream on this device</button><button className="secondary-btn" onClick={() => window.ZyvorynNative?.openFloatingControls()}><Radio size={14}/> Open floating controls</button></>}<a href={liveSession.watchUrl} target="_blank" rel="noreferrer">Open YouTube event <ArrowUpRight size={13}/></a><small>Stream key is only held in this page session. Copy it now and never share it. ZYVORYN does not save the key to your profile.</small></div>}</div></>}

        {(active === "Integrations" || active === "Destinations") && <><PageHeading eyebrow="CONNECTED SERVICES" title={active === "Destinations" ? "Streaming destinations" : "Integrations"} subtitle="Each connection has its own permission and can be revoked independently."/><div className="integration-grid"><IntegrationCard icon={<CircleUserRound size={21}/>} title="Google sign-in" detail="Sign in securely to your ZYVORYN creator account using Google identity only." status={user ? "Connected" : "Not connected"} action={user ? "Connected" : "Connect Google"} onClick={() => window.location.assign("/auth/google")} disabled={!!user}/><IntegrationCard icon={<Youtube size={21}/>} title="YouTube channel" detail={youtubeConnection ? (youtubeConnection.channelHandle || youtubeConnection.channelTitle || "Your channel is connected.") : "Connect your channel to save its handle automatically and enable destination features."} status={youtubeConnection ? "Connected" : "Not connected"} action={youtubeConnection ? "Disconnect" : "Connect YouTube"} onClick={youtubeConnection ? disconnectYouTube : () => window.location.assign("/api/integrations/youtube/connect")} disabled={busy}/><IntegrationCard icon={<Radio size={21}/>} title="YouTube Live control" detail={youtubeConnection?.liveEnabled ? "Live broadcast permission is enabled. Broadcast creation can now be requested securely." : youtubeConnection ? "Optional expanded permission. Google will show a separate consent screen before ZYVORYN can create or manage live events." : "Connect your YouTube channel first, then enable Live control separately."} status={youtubeConnection?.liveEnabled ? "Connected" : youtubeConnection ? "Permission needed" : "Not connected"} action={youtubeConnection?.liveEnabled ? "Permission enabled" : youtubeConnection ? "Enable YouTube Live" : "Connect YouTube first"} onClick={youtubeConnection ? () => window.location.assign("/api/integrations/youtube/connect?mode=live") : undefined} disabled={busy || !youtubeConnection}/><IntegrationCard icon={<Mail size={21}/>} title="Gmail tools" detail="Email sending will require a separate Gmail permission and verified Google OAuth app." status="Not configured" action="Setup required" disabled/><IntegrationCard icon={<Radio size={21}/>} title="Other streaming platforms" detail={billingSubscription.plan_key === "free" ? "Upgrade to a paid plan to unlock non-YouTube destinations. Your free plan is limited to YouTube." : "Your paid plan includes all supported destinations. The external streaming provider still needs to be connected before these platforms can go live."} status={billingSubscription.plan_key === "free" ? "Paid feature" : "Provider setup needed"} action={billingSubscription.plan_key === "free" ? "View paid plans" : "Provider required"} onClick={billingSubscription.plan_key === "free" ? () => setActive("Plans & billing") : undefined} disabled={billingSubscription.plan_key !== "free"}/></div><div className="panel security-note"><ShieldCheck size={19}/><div><b>Permission-first by design</b><p>Basic sign-in never requests Gmail or YouTube access. YouTube Live management is a separate optional Google consent. ZYVORYN does not store provider tokens in browser storage.</p></div></div></>}

        {active === "Analytics" && <><PageHeading eyebrow="PERFORMANCE" title="Creator analytics" subtitle="Workspace activity and channel totals from connected services."/><div className="stat-grid analytics-stats"><div className="stat-card"><span>STREAM DRAFTS</span><b>{stats.total}</b><small>Total saved broadcasts</small></div><div className="stat-card"><span>LIVE BROADCASTS</span><b>{stats.live}</b><small>Confirmed live status</small></div><div className="stat-card"><span>SCHEDULED</span><b>{stats.scheduled}</b><small>Upcoming broadcasts</small></div><div className="stat-card"><span>ENDED</span><b>{streams.filter(s => s.status === "ended").length}</b><small>Completed records</small></div></div>{youtubeConnection ? <div className="panel"><div className="panel-title"><div><h3>{youtubeConnection.channelTitle} · Channel totals</h3><p>{youtubeConnection.channelHandle || "Connected YouTube channel"} · Retrieved from YouTube Data API</p></div><button className="text-btn" onClick={loadWorkspace}><RefreshCw size={14}/> Refresh</button></div>{youtubeAnalytics ? <div className="stat-grid channel-stat-grid"><div className="stat-card"><span>CHANNEL VIEWS</span><b>{new Intl.NumberFormat().format(youtubeAnalytics.views)}</b><small>Lifetime channel views</small></div><div className="stat-card"><span>SUBSCRIBERS</span><b>{youtubeAnalytics.subscribersHidden ? "Hidden" : new Intl.NumberFormat().format(youtubeAnalytics.subscribers ?? 0)}</b><small>{youtubeAnalytics.subscribersHidden ? "Hidden by channel owner" : "Current public total"}</small></div><div className="stat-card"><span>VIDEOS</span><b>{new Intl.NumberFormat().format(youtubeAnalytics.videos)}</b><small>Published channel videos</small></div></div> : <EmptyState text="Channel totals are unavailable. Reconnect YouTube if access has expired."/>}</div> : <div className="panel"><h3>Connect YouTube to add channel totals</h3><p className="muted-copy">Your channel views, subscriber count and video count will appear here after you authorize your channel. Viewer activity and watch-time analytics are not available in this read-only connection.</p><button className="secondary-btn" onClick={() => setActive("Integrations")}>Open integrations <ArrowUpRight size={14}/></button></div>}<div className="panel"><h3>Live audience analytics are still pending</h3><p className="muted-copy">Concurrent viewers, watch time, chat activity and retention need a live broadcast integration and the appropriate YouTube permissions. ZYVORYN will only display provider-confirmed numbers.</p></div></>}

        {active === "Creator tools" && <><PageHeading eyebrow="CREATOR TOOLKIT" title="Creator tools" subtitle="Small practical utilities for planning and publishing your streams."/><div className="panel tool-panel"><div className="tool-heading"><div className="quick-icon purple"><WandSparkles size={20}/></div><div><h3>Stream announcement writer</h3><p>Generate a reusable announcement draft from your topic. Edit before publishing.</p></div></div><label className="field-label">What is your stream about?</label><input className="text-input" value={toolTopic} onChange={e => setToolTopic(e.target.value)} placeholder="e.g. Late-night gaming, Q&A, music production…"/><button className="primary-btn" onClick={generateCreatorCopy}><Sparkles size={15}/> Generate announcement</button>{generated && <div className="generated-copy"><pre>{generated}</pre><button className="secondary-btn" onClick={copyGenerated}><Copy size={14}/> Copy text</button></div>}</div><div className="panel tool-panel"><div className="tool-heading"><div className="quick-icon blue"><Clock3 size={20}/></div><div><h3>Stream checklist</h3><p>A quick pre-publish reminder.</p></div></div><p className="muted-copy">Check your title, thumbnail, audience settings, destination permissions, audio levels, internet stability and moderation plan before going live.</p></div></>}

        {active === "Schedule" && <><PageHeading eyebrow="PLANNING" title="Stream schedule" subtitle="Saved plans from your ZYVORYN workspace, with clear save status and timing." action={<button className="primary-btn" onClick={openCreateStream}><Plus size={15}/> Plan a stream</button>}/>{!user ? <SignInPrompt/> : <div className="panel stream-panel"><div className="panel-title"><div><h3>Upcoming in ZYVORYN</h3><p>{streams.filter(s => s.status === "scheduled").length} saved schedule{streams.filter(s => s.status === "scheduled").length === 1 ? "" : "s"}</p></div><div className="schedule-actions"><button className="text-btn" onClick={loadWorkspace}><RefreshCw size={14}/> Refresh</button><button className="text-btn" onClick={syncYouTubeSchedules} disabled={syncingYouTube || !youtubeConnection?.liveEnabled}><Youtube size={14}/> {syncingYouTube ? "Syncing…" : "Sync YouTube"}</button></div></div>{loading ? <EmptyState text="Checking your saved schedule…"/> : streams.filter(s => s.status === "scheduled").length ? <div className="stream-list">{streams.filter(s => s.status === "scheduled").sort((a,b) => new Date(a.scheduled_for || 0).getTime() - new Date(b.scheduled_for || 0).getTime()).map(s => <div className="schedule-card" key={s.id}><div className="schedule-card-icon"><CalendarDays size={19}/></div><div className="schedule-card-main"><b>{s.title}</b><span>{s.scheduled_for ? new Date(s.scheduled_for).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"}) : "Time not set"}</span><small>{s.description || "No description added"}</small></div><div className="schedule-card-status"><Check size={13}/> {s.youtube_broadcast_id ? "LINKED TO YOUTUBE" : "SAVED IN ZYVORYN"}</div>{s.youtube_broadcast_id ? <a className="schedule-youtube-link" href={s.youtube_watch_url || "https://www.youtube.com/watch?v=" + s.youtube_broadcast_id} target="_blank" rel="noreferrer">Open YouTube <ExternalLink size={12}/></a> : <button className="schedule-create-youtube" onClick={() => createYouTubeEventForSchedule(s)} disabled={creatingLive || !youtubeConnection?.liveEnabled} title={!youtubeConnection?.liveEnabled ? "Enable YouTube Live permission in Integrations first" : "Create a matching YouTube event"}><Youtube size={13}/> {creatingLive ? "Creating…" : "Create YouTube event"}</button>}<button className="mini-icon" onClick={() => editStream(s)} title="Edit scheduled stream"><Pencil size={15}/></button></div>)}</div> : <EmptyState text="No saved schedules yet. Choose Plan a stream, set a future date and save it."/ > }<p className="schedule-sync-note"><CalendarDays size={14}/> Save a schedule here, then choose Create YouTube event to create the matching event at the exact same date and time. Sync YouTube refreshes the provider status for linked broadcasts. Events created directly on YouTube appear in the separate channel list below; they are not silently copied into your ZYVORYN plans.</p>{liveSession && <div className="generated-copy"><b>{liveSession.title} · YouTube event linked</b><p>{liveSession.note}</p><a href={liveSession.watchUrl} target="_blank" rel="noreferrer">Open YouTube event <ExternalLink size={13}/></a><button className="secondary-btn" onClick={copyLiveDestination}><Copy size={14}/> Copy full {liveSession.ingest.protocol} destination</button><small>Copy the stream key now and keep it private. ZYVORYN does not save it.</small></div>}{youtubeBroadcasts.length > 0 && <div className="youtube-schedule-list"><div className="panel-title"><div><h3>YouTube channel broadcasts</h3><p>{youtubeBroadcasts.length} events returned by YouTube</p></div></div>{youtubeBroadcasts.map(b => <div className="youtube-schedule-row" key={b.broadcastId}><div><b>{b.title}</b><small>{b.scheduledStartTime ? new Date(b.scheduledStartTime).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"}) : b.actualStartTime ? "Started " + new Date(b.actualStartTime).toLocaleString() : "Time not provided"}</small></div><span>{b.lifeCycleStatus.replace(/([A-Z])/g," $1").toUpperCase()}</span><a href={b.watchUrl} target="_blank" rel="noreferrer">Open <ExternalLink size={12}/></a></div>)}</div>}</div>}</>}

        {active === "Preferences" && <><PageHeading eyebrow="PRIVATE ACCOUNT" title="Account settings" subtitle="Your ZYVORYN profile details are private and visible only to you."/>{!user ? <SignInPrompt/> : <div className="panel profile-form"><label className="field-label">Display name</label><input className="text-input" value={profileName} onChange={e => setProfileName(e.target.value)} maxLength={80} placeholder="Your creator name"/><label className="field-label">YouTube channel identity</label><div className="channel-identity-note"><Youtube size={18}/><div><b>{youtubeConnection ? youtubeConnection.channelTitle : "Added automatically when you connect YouTube"}</b><small>{youtubeConnection ? (youtubeConnection.channelHandle || "Channel connected. YouTube has not supplied a public handle for this channel.") : "No separate ZYVORYN username or public profile search is needed."}</small></div></div><label className="field-label">Private bio</label><textarea className="text-input" value={bio} onChange={e => setBio(e.target.value)} maxLength={280} rows={4} placeholder="A note about your creator workspace…"/><button className="primary-btn" onClick={saveProfile} disabled={busy}><Check size={15}/> {busy ? "Saving…" : "Save account details"}</button></div>}</>}

        {active === "Audience" && <><PageHeading eyebrow="COMMUNITY" title="Audience" subtitle="Community tools will activate after a live destination is connected."/><div className="panel"><div className="status-visual"><div className="status-ring"><Users size={26}/></div><div><b>Your audience space is ready to connect</b><small>Live chat moderation, audience activity and community insights require a connected YouTube channel.</small></div></div><button className="secondary-btn" onClick={() => setActive("Integrations")}>Open integrations <ArrowUpRight size={14}/></button></div></>}


        {active === "Plans & billing" && <><PageHeading eyebrow="ZYVORYN MEMBERSHIP" title="Choose the tools your channel needs." subtitle="Compare every plan before paying. Your price is automatically shown in your region's currency." action={<div className="billing-interval"><button className={billingInterval === "month" ? "selected" : ""} onClick={() => setBillingInterval("month")}>Monthly</button><button className={billingInterval === "year" ? "selected" : ""} onClick={() => setBillingInterval("year")}>Yearly · save around 2 months</button></div>}/><div className="billing-region-note panel"><div><span className="eyebrow">REGIONAL PRICING</span><b>{billingRegion.loading ? "Checking your region…" : billingRegion.currency === "INR" ? "India · Prices in Indian Rupees (INR)" : "Outside India · Prices in US Dollars (USD)"}</b><p>{billingRegion.currency === "INR" ? "Customers detected in India see ₹ prices only. Checkout will use an INR price." : "Customers detected outside India see $ USD prices only. Checkout will use a USD price."} Your region is checked by the server when checkout starts.</p></div><span className="billing-region-code">{billingRegion.loading ? "…" : billingRegion.currency}</span></div>{!user ? <SignInPrompt/> : <><div className="billing-current panel"><div><span className="eyebrow">CURRENT MEMBERSHIP</span><h3>{billingSubscription.plan_key === "free" ? "Free Creator" : billingSubscription.plan_key.replace("_"," ").replace(/\b\w/g, c => c.toUpperCase())}</h3><p>{billingSubscription.status === "active" || billingSubscription.status === "trialing" ? "Your paid membership is active and verified." : "You are currently using Free Creator. Paid tools remain locked until payment is confirmed."}{billingSubscription.current_period_ends_at ? " Current period ends " + new Date(billingSubscription.current_period_ends_at).toLocaleDateString() + "." : ""}</p></div><div className="billing-current-actions"><span className={billingSubscription.status === "active" ? "billing-status active" : "billing-status"}>{billingSubscription.status.toUpperCase()}</span>{billingSubscription.plan_key !== "free" && <button className="billing-manage-btn" onClick={openBillingPortal} disabled={billingPortalBusy}>{billingPortalBusy ? "Opening…" : "Manage billing"} <ExternalLink size={13}/></button>}</div></div><div className="billing-grid"><article className="billing-card"><span className="billing-kicker">FREE · GET STARTED</span><h3>Free Creator</h3><div className="billing-price">{billingRegion.loading ? "…" : billingRegion.currency === "INR" ? "₹0" : "$0"} <small>/ forever</small></div><p>Learn the workspace and prepare YouTube broadcasts without a subscription.</p><ul><li>YouTube destination only</li><li>ZYVORYN watermark stays on free preview/recordings</li><li>Basic stream drafts and scheduling workspace</li><li>One connected YouTube channel</li><li>Standard workspace tools</li></ul><div className="billing-includes"><b>Not included:</b> other destinations, watermark removal, paid-tier entitlements or simultaneous multistreaming.</div><button className="billing-plan-btn secondary" disabled>{billingSubscription.plan_key === "free" ? "Your current plan" : "Free plan included"}</button></article><article className="billing-card"><span className="billing-kicker">FOR SOLO CREATORS</span><h3>Creator Plus</h3><div className="billing-price">{billingRegion.loading ? "…" : billingRegion.currency === "INR" ? (billingInterval === "month" ? "₹299" : "₹2,990") : (billingInterval === "month" ? "$4.99" : "$49.99")} <small>/{billingInterval === "month" ? "month" : "year"}</small></div><p>For creators who need more sessions and a cleaner, watermark-free output.</p><ul><li>Everything in Free Creator</li><li>Unlimited streaming sessions</li><li>Remove ZYVORYN watermark</li><li>Access to configured, supported destinations</li><li>Enhanced channel analytics where the connected platform provides data</li></ul><div className="billing-includes"><b>Not included:</b> simultaneous multi-platform streaming, Pro-only creator tools or Studio team features.</div><button className="billing-plan-btn" onClick={() => startBillingCheckout("creator_plus")} disabled={billingBusy || billingRegion.loading || billingSubscription.plan_key === "creator_plus" && billingSubscription.status === "active"}>{billingBusy ? "Preparing secure checkout…" : "Choose Creator Plus"} <ArrowUpRight size={15}/></button></article><article className="billing-card featured"><span className="billing-kicker">FOR GROWING CREATORS</span><h3>Creator Pro</h3><div className="billing-price">{billingRegion.loading ? "…" : billingRegion.currency === "INR" ? (billingInterval === "month" ? "₹799" : "₹7,990") : (billingInterval === "month" ? "$12.99" : "$129.99")} <small>/{billingInterval === "month" ? "month" : "year"}</small></div><p>For creators who want the Plus benefits with more creator and production tools.</p><ul><li>Everything in Creator Plus</li><li>Advanced analytics and creator tools as they become available</li><li>Expanded production controls when enabled</li><li>All configured supported destinations</li></ul><div className="billing-includes"><b>Not included:</b> simultaneous multistreaming across platforms; that is reserved for Studio.</div><button className="billing-plan-btn" onClick={() => startBillingCheckout("creator_pro")} disabled={billingBusy || billingRegion.loading || billingSubscription.plan_key === "creator_pro" && billingSubscription.status === "active"}>{billingBusy ? "Preparing secure checkout…" : "Choose Creator Pro"} <ArrowUpRight size={15}/></button></article><article className="billing-card"><span className="billing-kicker">FOR TEAMS & MULTISTREAM</span><h3>Studio</h3><div className="billing-price">{billingRegion.loading ? "…" : billingRegion.currency === "INR" ? (billingInterval === "month" ? "₹1,999" : "₹19,990") : (billingInterval === "month" ? "$29.99" : "$299.99")} <small>/{billingInterval === "month" ? "month" : "year"}</small></div><p>For teams that need the highest tier and simultaneous multi-platform output.</p><ul><li>Everything in Creator Pro</li><li>Simultaneous multistream entitlement</li><li>Team workspace features as they are released</li><li>Priority onboarding support</li></ul><div className="billing-includes"><b>Important:</b> simultaneous streaming requires the production encoder and destination integrations to be enabled. A plan alone does not create a live broadcast.</div><button className="billing-plan-btn" onClick={() => startBillingCheckout("studio")} disabled={billingBusy || billingRegion.loading || billingSubscription.plan_key === "studio" && billingSubscription.status === "active"}>{billingBusy ? "Preparing secure checkout…" : "Choose Studio"} <ArrowUpRight size={15}/></button></article></div><div className="billing-compare panel"><h3>What changes when you upgrade?</h3><div className="billing-compare-row"><b>Feature</b><b>Free</b><b>Plus</b><b>Pro</b><b>Studio</b></div><div className="billing-compare-row"><span>Watermark removal</span><span>—</span><span>Yes</span><span>Yes</span><span>Yes</span></div><div className="billing-compare-row"><span>Streaming sessions</span><span>Basic</span><span>Unlimited</span><span>Unlimited</span><span>Unlimited</span></div><div className="billing-compare-row"><span>Destinations</span><span>YouTube</span><span>Supported</span><span>Supported</span><span>Supported</span></div><div className="billing-compare-row"><span>Simultaneous multistream</span><span>—</span><span>—</span><span>—</span><span>Studio tier</span></div><div className="billing-compare-row"><span>Advanced creator tools</span><span>—</span><span>Basic</span><span>Pro tier</span><span>Pro tier</span></div></div><div className="billing-footnote"><ShieldCheck size={17}/><p>Prices shown are regional list prices before any applicable taxes. India is billed in INR only; other countries are billed in USD only. The checkout provider confirms the final payable amount. Your paid features activate only after a verified payment-provider subscription event. Some advanced destination, encoder, analytics and team features depend on their integrations being enabled; they are clearly marked above and are not represented as live features until available.</p></div></>}</>}

        {active === "Help centre" && <><PageHeading eyebrow="SUPPORT & GUIDES" title="Help centre" subtitle="Clear answers about accounts, setup, streaming, recordings and plans."/><div className="panel help-panel"><section className="help-answer"><h3>1. How do I get started?</h3><p>First, create an account or log in. Next, connect your YouTube channel from Integrations, allow the requested YouTube permissions, and create a stream draft in Stream manager. Open Live Studio when your account and channel are ready.</p></section><section className="help-answer"><h3>2. Does opening Live Studio start a live broadcast?</h3><p>No. Camera Preview and Share Screen only show a local preview on this device. Record locally creates a file on your device. These controls do not publish a live stream or send your camera feed to viewers.</p></section><section className="help-answer"><h3>3. How do I create a real YouTube live event?</h3><p>Connect YouTube and enable YouTube Live permission in Integrations. In Live Studio, enter a broadcast title, choose its visibility, and select Create YouTube live event. YouTube returns a private RTMPS destination for your encoder. Keep the stream key secret.</p></section><section className="help-answer"><h3>4. Why is the live broadcast not starting from this website?</h3><p>Creating a YouTube event prepares the destination, but a separate, configured media encoder/ingest service is still required to send video to YouTube. ZYVORYN will not show a false LIVE status when no provider confirms the broadcast.</p></section><section className="help-answer"><h3>5. What is the difference between a draft and a YouTube event?</h3><p>A draft is a saved plan inside your ZYVORYN workspace. A YouTube event is created on your connected YouTube channel. Saving a draft does not publish a video, schedule a YouTube event, or start streaming.</p></section><section className="help-answer"><h3>6. Where can I manage my plan?</h3><p>Open Plans & Billing to review the available memberships and your current subscription. Paid tools unlock only after the payment provider confirms the subscription. If checkout is unavailable, paid access remains locked.</p></section><section className="help-answer"><h3>7. Where is my account data stored?</h3><p>Your account profile and stream drafts are stored in the ZYVORYN account database with user-level access controls. Your YouTube connection is managed separately and can be disconnected from Integrations.</p></section><section className="help-answer"><h3>8. How can I get support?</h3><p>Use the Support link in the footer or contact the ZYVORYN support team. Include the page name and the exact error message, but never send your password, verification code or stream key.</p></section></div></>}
      </div>
      <footer><div className="footer-brand"><img src="/zyvoryn-original.svg" alt="" /> <span>ZYVORYN</span><i>·</i> STREAM BEYOND LIMITS</div><span>Made for creators. Built to go further.</span><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/support">Support</a><a href="mailto:paysaathi.support@gmail.com">Contact</a></footer>
    </section>

    {showCreate && <div className="modal-backdrop" onClick={closeStreamModal}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">{editingStreamId ? "UPDATE BROADCAST" : "NEW BROADCAST"}</span><h2>{editingStreamId ? "Edit stream details" : "Create stream draft"}</h2></div><button className="mini-icon" onClick={closeStreamModal} disabled={busy}><X size={18}/></button></div><label className="field-label">Stream title</label><input className="text-input" value={title} onChange={e => setTitle(e.target.value)} placeholder="Give your stream a clear title" maxLength={120}/><label className="field-label">Description</label><textarea className="text-input" value={description} onChange={e => setDescription(e.target.value)} rows={4} placeholder="What will your audience see?"/><label className="field-label">Visibility</label><select className="text-input" value={visibility} onChange={e => setVisibility(e.target.value)}><option value="public">Public</option><option value="unlisted">Unlisted</option><option value="private">Private</option></select><label className="field-label">Schedule (optional)</label><input className="text-input" type="datetime-local" value={scheduledFor} onChange={e => setScheduledFor(e.target.value)}/><small className="field-help">Your schedule will appear in Stream schedule after saving. This saves your ZYVORYN plan; it does not publish or start a YouTube broadcast.</small><div className="modal-actions"><button className="secondary-btn" onClick={closeStreamModal} disabled={busy}>Cancel</button><button className="primary-btn" onClick={createStream} disabled={busy || !user}>{busy ? "Saving…" : editingStreamId ? "Save changes" : scheduledFor ? "Save schedule" : "Save draft"} <ArrowUpRight size={15}/></button></div></div></div>}
  </main>;
}

function PageHeading({ eyebrow, title, subtitle, action }: { eyebrow: string; title: string; subtitle: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow"><span className="pulse"/> {eyebrow}</div><h1>{title}</h1><p className="subtitle">{subtitle}</p></div>{action}</div>;
}
function EmptyState({ text }: { text: string }) { return <div className="empty-state"><Radio size={24}/><p>{text}</p></div>; }
function SignInPrompt() { return <div className="panel sign-in-prompt"><LockKeyhole size={26}/><h3>Sign in to continue</h3><p>Your streams and creator profile are private to your account.</p><div className="auth-prompt-actions"><a className="primary-btn" href="/login">Log in <ArrowUpRight size={15}/></a><a className="secondary-btn" href="/signup">Create account</a></div></div>; }
function ChecklistItem({ title, detail, done }: { title: string; detail: string; done: boolean }) { return <div className="checklist-item"><div className={done ? "check-circle done" : "check-circle"}>{done ? <Check size={13}/> : <span/>}</div><div><b>{title}</b><small>{detail}</small></div><span className={done ? "green" : "muted"}>{done ? "READY" : "PENDING"}</span></div>; }
function IntegrationCard({ icon, title, detail, status, action, onClick, disabled }: { icon: React.ReactNode; title: string; detail: string; status: string; action: string; onClick?: () => void; disabled?: boolean }) { return <div className="panel integration-card"><div className="integration-icon">{icon}</div><div className="integration-title"><h3>{title}</h3><span className={status === "Connected" ? "connected-pill" : "pending-pill"}>{status}</span></div><p>{detail}</p><button className="secondary-btn" onClick={onClick} disabled={disabled}>{action} {disabled ? <Check size={14}/> : <ArrowUpRight size={14}/>}</button></div>; }


function CaptureStudio({ watermark = true }: { watermark?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const recordingUrlRef = useRef("");
  const animationRef = useRef<number | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [captureMode, setCaptureMode] = useState<"camera" | "screen">("camera");
  const [recording, setRecording] = useState(false);
  const [muted, setMuted] = useState(false);
  const [captureError, setCaptureError] = useState("");
  const [recordingUrl, setRecordingUrl] = useState("");
  const [recordingName, setRecordingName] = useState("");
  const [cameraDevices, setCameraDevices] = useState<MediaDeviceInfo[]>([]);
  const [microphoneDevices, setMicrophoneDevices] = useState<MediaDeviceInfo[]>([]);
  const [cameraId, setCameraId] = useState("");
  const [microphoneId, setMicrophoneId] = useState("");

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      setCameraDevices(devices.filter(device => device.kind === "videoinput"));
      setMicrophoneDevices(devices.filter(device => device.kind === "audioinput"));
    } catch {
      setCaptureError("Could not list connected camera and microphone devices.");
    }
  }, []);

  useEffect(() => {
    const onDeviceChange = () => { void refreshDevices(); };
    navigator.mediaDevices?.addEventListener?.("devicechange", onDeviceChange);
    return () => navigator.mediaDevices?.removeEventListener?.("devicechange", onDeviceChange);
  }, [refreshDevices]);

  const startCapture = async (mode: "camera" | "screen" = "camera") => {
    setCaptureError("");
    let displayStream: MediaStream | null = null;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("Device capture requires HTTPS and a browser that supports media devices.");
      const audio: MediaTrackConstraints | boolean = microphoneId ? { deviceId: { exact: microphoneId } } : true;
      let media: MediaStream;
      if (mode === "screen") {
        if (!navigator.mediaDevices.getDisplayMedia) throw new Error("Screen sharing is not supported by this browser. Try a recent desktop browser.");
        displayStream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30, max: 60 } }, audio: false });
        const microphone = await navigator.mediaDevices.getUserMedia({ video: false, audio });
        media = new MediaStream([...displayStream.getVideoTracks(), ...displayStream.getAudioTracks(), ...microphone.getAudioTracks()]);
      } else {
        const video: MediaTrackConstraints = { width: { ideal: 1280 }, height: { ideal: 720 }, ...(cameraId ? { deviceId: { exact: cameraId } } : { facingMode: "user" }) };
        media = await navigator.mediaDevices.getUserMedia({ video, audio });
      }
      mediaRef.current = media;
      setCaptureMode(mode);
      if (videoRef.current) {
        videoRef.current.srcObject = media;
        await videoRef.current.play().catch(() => undefined);
      }
      media.getTracks().forEach(track => track.addEventListener("ended", () => {
        if (mediaRef.current !== media) return;
        setCaptureError("A camera or microphone was disconnected. Check the device and start capture again.");
        if (recorderRef.current?.state === "recording") recorderRef.current.stop();
        media.getTracks().forEach(item => item.stop());
        mediaRef.current = null;
        if (videoRef.current) videoRef.current.srcObject = null;
        setCapturing(false);
        setRecording(false);
      }, { once: true }));
      setCapturing(true);
      await refreshDevices();
    } catch (e) {
      displayStream?.getTracks().forEach(track => track.stop());
      setCaptureError(e instanceof Error ? e.message : "Could not access your camera, microphone or screen. Check browser permissions.");
    }
  };

  const stopCapture = () => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    mediaRef.current?.getTracks().forEach(track => track.stop());
    mediaRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCapturing(false);
    setRecording(false);
    setMuted(false);
  };

  const toggleMute = () => {
    const next = !muted;
    mediaRef.current?.getAudioTracks().forEach(track => { track.enabled = !next; });
    setMuted(next);
  };

  const startRecording = () => {
    const media = mediaRef.current;
    if (!media) return;
    if (typeof MediaRecorder === "undefined") { setCaptureError("This browser does not support local recording."); return; }
    const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
    try {
      chunksRef.current = [];
      const sourceVideo = videoRef.current;
      if (!sourceVideo) throw new Error("The camera or screen preview is not ready yet.");
      const canvas = document.createElement("canvas");
      canvas.width = 1280; canvas.height = 720;
      const context = canvas.getContext("2d");
      if (!context || !canvas.captureStream) throw new Error("This browser cannot apply the creator watermark to a recording.");
      const drawFrame = () => {
        if (!sourceVideo || sourceVideo.readyState < 2) { animationRef.current = requestAnimationFrame(drawFrame); return; }
        context.drawImage(sourceVideo, 0, 0, canvas.width, canvas.height);
        if (watermark) {
          context.save();
          context.textAlign = "right";
          context.shadowColor = "rgba(0,0,0,.7)";
          context.shadowBlur = 12;
          const mark = new Image();
          mark.src = "/zyvoryn-original.svg";
          if (mark.complete && mark.naturalWidth > 0) context.drawImage(mark, canvas.width - 146, canvas.height - 100, 104, 66);
          context.font = "700 18px Arial";
          context.fillStyle = "rgba(255,255,255,.92)";
          context.fillText("ZYVORYN", canvas.width - 28, canvas.height - 18);
          context.restore();
        }
        animationRef.current = requestAnimationFrame(drawFrame);
      };
      drawFrame();
      const composed = canvas.captureStream(30);
      media.getAudioTracks().forEach(track => composed.addTrack(track));
      const recorder = new MediaRecorder(composed, mime ? { mimeType: mime } : undefined);
      recorder.ondataavailable = event => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = () => {
        if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
        composed.getTracks().forEach(track => track.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
        if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
        const url = URL.createObjectURL(blob);
        recordingUrlRef.current = url;
        setRecordingUrl(url);
        setRecordingName(`zyvoryn-recording-${new Date().toISOString().replace(/[:.]/g, "-")}.webm`);
      };
      recorder.onerror = () => setCaptureError("The browser stopped the recording unexpectedly. Try again.");
      recorder.start(1000);
      recorderRef.current = recorder;
      setRecording(true);
      setCaptureError("");
    } catch (e) {
      setCaptureError(e instanceof Error ? e.message : "Recording could not start.");
    }
  };

  const stopRecording = () => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    setRecording(false);
  };

  useEffect(() => () => {
    mediaRef.current?.getTracks().forEach(track => track.stop());
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
  }, []);

  return <div className="panel studio-preview">
    <div className="preview-top"><span><span className="live-dot"/> LOCAL DEVICE PREVIEW</span><span className="status-pill">{recording ? "RECORDING" : capturing ? (captureMode === "screen" ? "SCREEN SHARING" : "CAMERA PREVIEW") : "STANDBY"}</span></div>
    <div className="capture-stage">
      <video ref={videoRef} autoPlay muted playsInline className={capturing ? "capture-video visible" : "capture-video"}/>{capturing && watermark && <span className="capture-watermark"><img src="/zyvoryn-original.svg" alt=""/><b>ZYVORYN</b></span>}
      {!capturing && <div className="capture-placeholder"><div className="preview-orb"><img src="/zyvoryn-original.svg" alt="ZYVORYN logo"/></div><b>Your studio is standing by</b><small>Choose a camera preview or share a screen. Capture stays on this device and is never broadcast or uploaded.</small></div>}
      {recording && <span className="recording-indicator"><i/> REC</span>}
    </div>
    <div className="capture-device-grid">
      <label><span>CAMERA</span><select className="text-input" value={cameraId} onChange={e => setCameraId(e.target.value)} disabled={capturing}><option value="">Default camera</option>{cameraDevices.map(device => <option key={device.deviceId} value={device.deviceId}>{device.label || "Camera"}</option>)}</select></label>
      <label><span>MICROPHONE</span><select className="text-input" value={microphoneId} onChange={e => setMicrophoneId(e.target.value)} disabled={capturing}><option value="">Default microphone</option>{microphoneDevices.map(device => <option key={device.deviceId} value={device.deviceId}>{device.label || "Microphone"}</option>)}</select></label>
    </div>
    {captureError && <div className="capture-error" role="alert">{captureError}</div>}
    <div className="preview-actions">
      {!capturing ? <><button className="primary-btn" onClick={() => startCapture("camera")}><Video size={15}/> Camera preview</button><button className="secondary-btn" onClick={() => startCapture("screen")}><MonitorPlay size={15}/> Share screen</button></> : <>
        <button className="secondary-btn" onClick={toggleMute}><AudioLines size={15}/> {muted ? "Unmute mic" : "Mute mic"}</button>
        {!recording ? <button className="secondary-btn" onClick={startRecording}><Radio size={15}/> Record locally</button> : <button className="secondary-btn stop-record" onClick={stopRecording}>Stop recording</button>}
        <button className="secondary-btn" onClick={stopCapture}>Stop capture</button>
      </>}
    </div>
    {recordingUrl && <div className="recording-download"><span>Local recording ready</span><a href={recordingUrl} download={recordingName}>Download WebM <ArrowUpRight size={13}/></a></div>}
    <p className="capture-disclaimer">{captureMode === "screen" ? "Screen capture records your selected display and microphone. System audio capture is not included." : "Local preview and recording only — live broadcasting requires a configured media ingest provider."}</p>
  </div>;
}
