"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowRight, LockKeyhole } from "lucide-react";
import { SiteHeader } from "@/components/SiteChrome";
import { supabaseClient } from "@/lib/supabaseClient";

export default function UpdatePasswordPage() {
  const [password,setPassword]=useState(""); const [confirm,setConfirm]=useState(""); const [message,setMessage]=useState(""); const [success,setSuccess]=useState(false); const [busy,setBusy]=useState(false);
  const submit=async(event:FormEvent)=>{event.preventDefault();if(password!==confirm){setMessage("Passwords do not match.");return;}setBusy(true);const{error}=await supabaseClient.auth.updateUser({password});setMessage(error?error.message:"Your password has been updated.");setSuccess(!error);setBusy(false);};
  return <main className="auth-page"><SiteHeader/><section className="auth-layout page-shell"><div className="auth-intro"><p className="eyebrow">Secure recovery</p><h1>Choose a new password.</h1><p>Use at least eight characters and avoid reusing a password from another account.</p></div><div className="auth-card"><div className="auth-card__heading"><p className="eyebrow eyebrow--dark">New password</p><h2>Protect your account</h2></div><form className="auth-form" onSubmit={submit}><label>New password<div className="input-with-icon"><LockKeyhole size={18}/><input type="password" minLength={8} value={password} onChange={(event)=>setPassword(event.target.value)} required autoComplete="new-password"/></div></label><label>Confirm password<div className="input-with-icon"><LockKeyhole size={18}/><input type="password" minLength={8} value={confirm} onChange={(event)=>setConfirm(event.target.value)} required autoComplete="new-password"/></div></label>{message&&<p className={`form-message form-message--${success?"success":"error"}`} role="status">{message}</p>}{success?<Link href="/login" className="primary-button auth-submit">Return to sign in <ArrowRight size={17}/></Link>:<button className="primary-button auth-submit" disabled={busy}>{busy?"Updating…":"Update password"}<ArrowRight size={17}/></button>}</form></div></section></main>;
}
