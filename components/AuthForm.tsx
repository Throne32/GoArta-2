"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/AuthContext";
import { SiteHeader } from "@/components/SiteChrome";
import { safeEventReturnPath } from "@/lib/eventReturn";

type Mode = "login" | "signup";
const oauthPendingKey = "goarta:oauth-pending";
const oauthReturnKey = "goarta:oauth-return-to";

function GoogleIcon() {
  return <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.3c1.9-1.8 3-4.4 3-7.6Z"/><path fill="#34A853" d="M12 22c2.8 0 5.1-.9 6.8-2.4l-3.3-2.6c-.9.6-2.1 1-3.5 1a6 6 0 0 1-5.6-4.1H3v2.7A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 13.9A6 6 0 0 1 6.1 12c0-.7.1-1.3.3-1.9V7.4H3A10 10 0 0 0 2 12c0 1.6.4 3.2 1 4.6l3.4-2.7Z"/><path fill="#EA4335" d="M12 6c1.5 0 2.9.5 3.9 1.5l3-3A10 10 0 0 0 3 7.4l3.4 2.7A6 6 0 0 1 12 6Z"/></svg>;
}

export default function AuthForm({ initialMode = "login", returnTo = null }: { initialMode?: Mode; returnTo?: string | null }) {
  const googleAuthEnabled = process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED === "true";
  const [mode, setMode] = useState<Mode>(initialMode);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const returningToEvent = Boolean(returnTo);
  const [message, setMessage] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const { login, signup, socialLogin, user, isLoading } = useAuth();
  const router = useRouter();
  const redirecting = useRef(false);

  useEffect(() => {
    if (isLoading || !user || redirecting.current) return;
    const oauthPending = sessionStorage.getItem(oauthPendingKey) === "1";
    if (!returnTo && !oauthPending) return;

    const storedReturn = safeEventReturnPath(sessionStorage.getItem(oauthReturnKey));
    sessionStorage.removeItem(oauthPendingKey);
    sessionStorage.removeItem(oauthReturnKey);
    redirecting.current = true;
    router.replace(returnTo || storedReturn || "/");
  }, [isLoading, user, router, returnTo]);

  const continueWithGoogle = async () => {
    setBusy(true);
    setMessage(null);
    sessionStorage.setItem(oauthPendingKey, "1");
    if (returnTo) sessionStorage.setItem(oauthReturnKey, returnTo);
    else sessionStorage.removeItem(oauthReturnKey);
    const result = await socialLogin("google");
    if (!result.success) {
      sessionStorage.removeItem(oauthPendingKey);
      sessionStorage.removeItem(oauthReturnKey);
      setMessage({ kind: "error", text: result.error || "Google sign-in could not start." });
      setBusy(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const result = mode === "login" ? await login(email, password) : await signup(email, password, firstName, lastName);
      if (result.success) {
        const signupMessage = "message" in result && typeof result.message === "string" ? result.message : undefined;
        setMessage({ kind: "success", text: mode === "login" ? "Welcome back. Taking you to GoArta…" : signupMessage || "Your GoArta account is ready." });
        if (mode === "login") {
          redirecting.current = true;
          router.replace(returnTo || "/dashboard");
        }
      } else {
        setMessage({ kind: "error", text: result.error || "We could not complete that request." });
      }
    } catch (error) {
      setMessage({ kind: "error", text: error instanceof Error ? error.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="auth-page">
      <SiteHeader />
      <div className="auth-orb auth-orb--one" aria-hidden="true" /><div className="auth-orb auth-orb--two" aria-hidden="true" />
      <section className="auth-layout page-shell">
        <div className="auth-intro"><p className="eyebrow">GoArta member access</p><h1>Return to the hearth of Goa.</h1><p>Access your cultural plans, saved gatherings and the tools that help local organizers bring new events to the calendar.</p><div className="auth-trust"><ShieldCheck size={22}/><span>Secure member access<br/><small>Your details stay private.</small></span></div></div>
        <div className="auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Account access"><button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "is-active" : ""} onClick={() => { setMode("login"); setMessage(null); }}>Sign in</button><button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "is-active" : ""} onClick={() => { setMode("signup"); setMessage(null); }}>Create account</button></div>
          <div className="auth-card__heading"><p className="eyebrow eyebrow--dark">{mode === "login" ? "Welcome back" : "Join GoArta"}</p><h2>{mode === "login" ? "Sign in to your account" : "Create your account"}</h2><p>{mode === "login" ? "Use your email or continue securely with Google." : "Save journeys and access organizer tools."}</p></div>
          {returningToEvent && <p className="form-message form-message--info" role="status">After signing in, you&apos;ll return to your event to submit the seat request.</p>}
          {googleAuthEnabled && <><button type="button" className="google-button" onClick={continueWithGoogle} disabled={busy}><GoogleIcon /> {busy ? "Opening Google…" : "Continue with Google"}</button><div className="auth-divider"><span>or continue with email</span></div></>}
          <form onSubmit={submit} className="auth-form">
            {mode === "signup" && <div className="auth-name-grid"><label>First name<input value={firstName} onChange={(event) => setFirstName(event.target.value)} required autoComplete="given-name" /></label><label>Last name<input value={lastName} onChange={(event) => setLastName(event.target.value)} required autoComplete="family-name" /></label></div>}
            <label>Email address<div className="input-with-icon"><Mail size={18}/><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required autoComplete="email" /></div></label>
            <label>Password<div className="input-with-icon"><LockKeyhole size={18}/><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" minLength={6} required autoComplete={mode === "login" ? "current-password" : "new-password"}/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div></label>
            {mode === "login" && <Link href="/forgot-password" className="auth-recovery-link">Forgot your password?</Link>}
            {message && <p className={`form-message form-message--${message.kind}`} role="status">{message.text}</p>}
            <button type="submit" className="primary-button auth-submit" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in to GoArta" : "Create my account"}<ArrowRight size={17}/></button>
          </form>
          <p className="auth-terms">By continuing, you agree to use GoArta respectfully and protect the privacy of local hosts.</p>
        </div>
      </section>
    </main>
  );
}
