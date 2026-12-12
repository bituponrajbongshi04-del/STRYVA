"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ShieldCheck, Mail, LockKeyhole } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export default function AdminLoginPage(){
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const router=useRouter();

 const submit=async(e:FormEvent)=>{
  e.preventDefault();setBusy(true);setError("");
  try{
   const supabase=getSupabaseBrowserClient();
   const {error:signInError}=await supabase.auth.signInWithPassword({email:email.trim(),password});
   if(signInError)throw signInError;
   const access=await fetch("/api/admin/verify",{method:"GET",cache:"no-store",headers:{"Cache-Control":"no-cache"}});
   if(!access.ok){
    const data=await access.json().catch(()=>({}));
    await supabase.auth.signOut();
    throw new Error(data.error || (access.status===403?"This email is not authorized for Owner Admin.":"Admin access could not be verified. Please try again."));
   }
   router.replace("/admin");router.refresh();
  }catch(err){setError(err instanceof Error?err.message:"Could not sign in. Check your email and password.");}
  finally{setBusy(false);}
 };

 return <main className="auth-shell">
  <section className="auth-visual">
   <Link href="/" className="auth-brand"><img src="/zyvoryn-original.svg" alt=""/> ZYVORYN</Link>
   <div className="auth-visual-copy"><div className="eyebrow">RESTRICTED OWNER ACCESS</div><h1>Platform<br/><em>control.</em></h1><p>Sign in with your authorized owner email and password to manage the ZYVORYN platform.</p></div>
   <div className="auth-visual-foot">SECURE ADMINISTRATION · ZYVORYN</div>
  </section>
  <section className="auth-card-wrap"><div className="auth-card">
   <Link href="/" className="auth-back"><ArrowLeft size={14}/> Back to website</Link>
   <h2>Admin sign in</h2><p>Use your owner email and password. Google sign-in is not required.</p>
   {error&&<div className="auth-error" role="alert">{error}</div>}
   <form onSubmit={submit}>
    <div className="auth-field"><label htmlFor="admin-email">OWNER EMAIL ADDRESS</label><div className="admin-login-input"><Mail size={16}/><input id="admin-email" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="owner@example.com"/></div></div>
    <div className="auth-field"><label htmlFor="admin-password">PASSWORD</label><div className="admin-login-input"><LockKeyhole size={16}/><input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/></div></div>
    <button className="auth-submit" disabled={busy}>{busy?"Verifying owner access…":"Sign in to Admin"} <ArrowUpRight size={15}/></button>
   </form>
   <div className="auth-switch"><ShieldCheck size={13}/> Owner-only access · Verified securely by the server</div>
   <div className="auth-links"><Link href="/forgot-password">Forgot password?</Link><span>Password login · OTP can be added after this test</span></div>
  </div></section>
 </main>;
}
