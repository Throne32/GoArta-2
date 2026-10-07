"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Mail } from "lucide-react";
import { SiteHeader } from "@/components/SiteChrome";
import { supabaseClient } from "@/lib/supabaseClient";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setBusy(true); setMessage("");
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/update-password` });
    setMessage(error ? error.message : "If an account exists for that address, a recovery link has been sent."); setBusy(false);
  };
  return <main className="auth-page"><SiteHeader/><section className="auth-layout page-shell"><div className="auth-intro"><p className="eyebrow">Account recovery</p><h1>Find your way back.</h1><p>Enter the email connected to your GoArta account. We&apos;ll send a secure recovery link.</p></div><div className="auth-card"><Link href="/login" className="back-link back-link--dark"><ArrowLeft size={17}/> Back to sign in</Link><div className="auth-card__heading"><p className="eyebrow eyebrow--dark">Reset password</p><h2>Check your email</h2><p>Recovery links expire for your security.</p></div><form className="auth-form" onSubmit={submit}><label>Email address<div className="input-with-icon"><Mail size={18}/><input type="email" value={email} onChange={(event)=>setEmail(event.target.value)} required autoComplete="email"/></div></label>{message&&<p className="form-message form-message--success" role="status">{message}</p>}<button className="primary-button auth-submit" disabled={busy}>{busy?"Sending…":"Send recovery link"}<ArrowRight size={17}/></button></form></div></section></main>;
}

