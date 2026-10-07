"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarHeart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthContext";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { authenticatedHeaders } from "@/lib/authHeaders";

export default function OrganizerSetupPage() {
  const router = useRouter();
  const { user, isLoading, refreshProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const activateOrganizer = async () => {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/organizer/activate", { method: "POST", headers: await authenticatedHeaders() });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to activate organizer access.");
      await refreshProfile();
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to activate organizer access.");
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) return <main className="goarta-page admin-page"><SiteHeader /><div className="empty-state"><h2>Checking organizer access…</h2></div></main>;
  if (!user) return <main className="goarta-page admin-page"><SiteHeader /><div className="empty-state"><span>Organizer access</span><h2>Sign in to continue.</h2><p>Create an account before opening your Organizer Studio.</p><Link className="primary-button" href="/login">Sign in</Link></div><SiteFooter /></main>;
  if (user.role === "organizer" || user.role === "admin") return <main className="goarta-page admin-page"><SiteHeader /><div className="empty-state"><CalendarHeart size={42}/><span>Organizer access ready</span><h2>Your studio is already open.</h2><Link className="primary-button" href="/dashboard">Open Organizer Studio <ArrowRight size={17}/></Link></div><SiteFooter /></main>;

  return <main className="goarta-page admin-page">
    <SiteHeader />
    <section className="admin-hero"><div className="page-shell admin-hero__inner"><div><p className="eyebrow">Host with GoArta</p><h1>Bring a gathering<br/>to the calendar.</h1><p>Activate organizer access to create event drafts and submit cultural gatherings for administrator review.</p></div><CalendarHeart size={54} aria-hidden="true"/></div></section>
    <section className="page-shell admin-layout"><div className="admin-panel admin-setup-card">
      <div><p className="eyebrow">Signed-in account</p><h2>{user.email}</h2><p>You can prepare events and upload images. Every submitted event remains private until an administrator approves it.</p></div>
      {message && <p className="form-message form-message--error" role="alert">{message}</p>}
      <button type="button" className="primary-button primary-button--sand" onClick={activateOrganizer} disabled={busy}>{busy ? "Opening your studio…" : "Become an organizer"}<ArrowRight size={17}/></button>
      <small>Administrator access cannot be created or changed from the website.</small>
    </div></section>
    <SiteFooter />
  </main>;
}
