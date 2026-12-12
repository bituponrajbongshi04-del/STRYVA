"use client";
import { useEffect, useState } from "react";
import { ShieldCheck, LockKeyhole, CreditCard, Globe2, UserPlus, AlertTriangle, RefreshCw, ArrowLeft, Save } from "lucide-react";

type Settings = {
 maintenance:{enabled:boolean;message:string};
 payments:{enabled:boolean;international_enabled:boolean;countries:Record<string,boolean>};
 signups:{enabled:boolean};
 lockdown:{enabled:boolean;reason:string};
 plans:Record<string,unknown>;
};
const defaults:Settings={maintenance:{enabled:false,message:"We are making ZYVORYN better. Please check back soon."},payments:{enabled:false,international_enabled:false,countries:{}},signups:{enabled:true},lockdown:{enabled:false,reason:""} ,plans:{}};
export default function AdminPage(){
 const [settings,setSettings]=useState<Settings>(defaults); const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false); const [error,setError]=useState(""); const [notice,setNotice]=useState(""); const [updatedAt,setUpdatedAt]=useState("");
 const load=async()=>{setLoading(true);setError("");try{const r=await fetch("/api/admin/control",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Admin access unavailable.");setSettings({...defaults,...d.settings});setUpdatedAt(d.updatedAt||"");}catch(e){setError(e instanceof Error?e.message:"Could not load admin settings.");}finally{setLoading(false);}};
 useEffect(()=>{void load();},[]);
 const patch=(fn:(s:Settings)=>Settings)=>setSettings(s=>fn(s));
 const save=async()=>{setSaving(true);setError("");setNotice("");try{const r=await fetch("/api/admin/control",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({settings})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Save failed.");setSettings({...defaults,...d.settings});setUpdatedAt(new Date().toISOString());setNotice("Platform controls saved securely.");}catch(e){setError(e instanceof Error?e.message:"Could not save settings.");}finally{setSaving(false);}};
 const toggle=(title:string,detail:string,value:boolean,onChange:(v:boolean)=>void,danger=false)=><div className="admin-control"><div><b>{title}</b><p>{detail}</p></div><button className={value?(danger?"admin-toggle danger":"admin-toggle on"):"admin-toggle"} onClick={()=>onChange(!value)} aria-pressed={value}>{value?"ON":"OFF"}</button></div>;
 return <main className="admin-shell"><header className="admin-header"><a href="/" className="admin-back"><ArrowLeft size={16}/> Workspace</a><div className="admin-brand"><img src="/zyvoryn-original.svg" alt=""/> ZYVORYN <span>OWNER CONSOLE</span></div><span className="admin-secure"><ShieldCheck size={15}/> Restricted access</span></header><section className="admin-content"><div className="admin-heading"><div><span className="admin-eyebrow">PLATFORM CONTROL CENTRE</span><h1>Owner Admin</h1><p>Critical controls for availability, billing and account safety.</p></div><button className="admin-save" onClick={save} disabled={loading||saving}><Save size={15}/>{saving?"Saving…":"Save changes"}</button></div>
 {error&&<div className="admin-alert error"><AlertTriangle size={16}/><div>{error}{error.toLowerCase().includes("sign in")&&<p><a href="/admin/login" className="admin-auth-link">Sign in to Owner Admin with Google</a></p>}</div></div>}{notice&&<div className="admin-alert success">{notice}</div>}
 {loading?<div className="admin-card">Loading secure settings…</div>:<>
 <div className="admin-warning"><LockKeyhole size={18}/><div><b>Owner-only controls</b><p>Changes affect the live platform. Keep emergency access secure. Payment activation still requires verified Paddle credentials and configured price IDs.</p></div></div>
 <div className="admin-grid">
 <section className="admin-card"><div className="admin-card-title"><span><AlertTriangle size={18}/></span><div><h2>Emergency & availability</h2><p>Temporarily pause customer access during updates or incidents.</p></div></div>
 {toggle("Maintenance mode","Show a maintenance screen to visitors; keep /admin and sign-in available.",settings.maintenance.enabled,v=>patch(s=>({...s,maintenance:{...s.maintenance,enabled:v}})),true)}
 <label className="admin-field">Maintenance message<textarea value={settings.maintenance.message} maxLength={240} onChange={e=>patch(s=>({...s,maintenance:{...s.maintenance,message:e.target.value}}))}/></label>
 {toggle("Emergency lockdown","Blocks checkout and new signups while you investigate a security incident.",settings.lockdown.enabled,v=>patch(s=>({...s,lockdown:{...s.lockdown,enabled:v}})),true)}
 <label className="admin-field">Lockdown reason (internal)<input value={settings.lockdown.reason} maxLength={240} onChange={e=>patch(s=>({...s,lockdown:{...s.lockdown,reason:e.target.value}}))}/></label>
 </section>
 <section className="admin-card"><div className="admin-card-title"><span><CreditCard size={18}/></span><div><h2>Payment controls</h2><p>Master switches for checkout availability.</p></div></div>
 {toggle("Payments worldwide","Master switch for all paid plan checkouts.",settings.payments.enabled,v=>patch(s=>({...s,payments:{...s.payments,enabled:v}})),true)}
 {toggle("International payments","Allow checkout outside the default domestic market.",settings.payments.international_enabled,v=>patch(s=>({...s,payments:{...s.payments,international_enabled:v}})))}
 {toggle("New account signups","Temporarily stop new account registration.",settings.signups.enabled,v=>patch(s=>({...s,signups:{enabled:v}})),true)}
 <div className="admin-country-list"><b>Country availability overrides</b><p>Turn off a country even while international checkout is enabled.</p><div>{[["IN","India"],["US","United States"],["GB","United Kingdom"],["CA","Canada"],["AU","Australia"],["DE","Germany"],["FR","France"],["SG","Singapore"]].map(([code,label])=><label key={code}><input type="checkbox" checked={settings.payments.countries[code] !== false} onChange={e=>patch(s=>({...s,payments:{...s.payments,countries:{...s.payments.countries,[code]:e.target.checked}}}))}/>{label}</label>)}</div></div>
 <div className="admin-note"><Globe2 size={16}/> Country switches are enforced at checkout using Vercel's country header. Regional amounts and Paddle price IDs still need provider-side configuration before changing customer-facing prices.</div>
 </section>
 </div>
 <section className="admin-card admin-audit"><div className="admin-card-title"><span><ShieldCheck size={18}/></span><div><h2>Security & audit</h2><p>Every save records an owner action. Keep a separate recovery route for account lockouts.</p></div></div><div className="admin-security-row"><b>Owner allowlist</b><span>Server-side ADMIN_EMAILS</span></div><div className="admin-security-row"><b>Privileged database access</b><span>Server only · service role never sent to browser</span></div><div className="admin-security-row"><b>Last saved</b><span>{updatedAt?new Date(updatedAt).toLocaleString():"Not yet recorded"}</span></div><button className="admin-refresh" onClick={()=>void load()}><RefreshCw size={14}/> Refresh settings</button></section>
 </>}</section></main>;
}
