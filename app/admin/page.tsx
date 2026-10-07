"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, RefreshCw, ShieldCheck, X } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { supabaseClient } from "@/lib/supabaseClient";

type ReviewEvent = { id: string; title: string; organizer_id: string; date_range: string; venue_name: string; publication_status: "pending" | "published" | "rejected"; created_at: string };

export default function AdminPage() {
  const { user, isLoading } = useAuth();
  const [events, setEvents] = useState<ReviewEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    if (user?.role !== "admin") { setLoading(false); return; }
    setLoading(true); setMessage("");
    try {
      const { data: eventRows, error: eventError } = await supabaseClient
        .from("events")
        .select("id,title,organizer_id,date_range,venue_name,publication_status,created_at")
        .order("created_at", { ascending: false });
      if (eventError) throw eventError;
      setEvents((eventRows || []) as ReviewEvent[]);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to load administration data."); }
    finally { setLoading(false); }
  }, [user?.role]);

  useEffect(() => { void load(); }, [load]);

  const updateEvent = async (id: string, publication_status: ReviewEvent["publication_status"]) => {
    setBusy(`event-${id}`); setMessage("");
    try {
      const { data: result, error } = await supabaseClient
        .from("events")
        .update({ publication_status, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("title,publication_status")
        .single();
      if (error) throw error;
      setEvents((current) => current.map((event) => event.id === id ? { ...event, publication_status: result.publication_status } : event));
      setMessage(`${result.title} is now ${result.publication_status}.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to update this event."); }
    finally { setBusy(""); }
  };

  if (isLoading || loading) return <main className="goarta-page admin-page"><SiteHeader /><div className="empty-state"><h2>Opening review desk…</h2></div></main>;
  if (!user) return <main className="goarta-page admin-page"><SiteHeader /><div className="empty-state"><span>Administrator access</span><h2>Sign in to continue.</h2><Link className="primary-button" href="/login">Sign in</Link></div><SiteFooter /></main>;
  if (user.role !== "admin") return <main className="goarta-page admin-page"><SiteHeader /><div className="empty-state"><span>Restricted workspace</span><h2>Administrator access is required.</h2><p>Administrator access is managed only through Supabase.</p><Link className="primary-button" href="/events">Return to events</Link></div><SiteFooter /></main>;

  const pending = events.filter((event) => event.publication_status === "pending");
  return <main className="goarta-page admin-page">
    <SiteHeader />
    <section className="admin-hero"><div className="page-shell admin-hero__inner"><div><p className="eyebrow">GoArta review desk</p><h1>Protect the calendar.<br/>Support trusted hosts.</h1><p>Review gatherings before they appear publicly. Administrator roles remain managed securely in Supabase.</p></div><ShieldCheck size={54} aria-hidden="true"/></div></section>
    <section className="page-shell admin-layout">
      <div className="admin-toolbar"><div><strong>{pending.length}</strong><span>events awaiting review</span></div><button type="button" className="secondary-button" onClick={() => void load()}><RefreshCw size={16}/> Refresh</button></div>
      {message && <p className="form-message form-message--success" role="status">{message}</p>}
      <section className="admin-panel"><div className="admin-panel__heading"><div><p className="eyebrow">Publishing queue</p><h2>Event submissions</h2></div><span>{events.length} reviewed or pending</span></div>
        {events.length === 0 ? <div className="admin-empty">No event submissions yet.</div> : <div className="admin-list">{events.map((event) => <article className="admin-row" key={event.id}><div><span className={`status-chip status-chip--${event.publication_status}`}>{event.publication_status}</span><h3>{event.title}</h3><p>{event.date_range} · {event.venue_name}</p></div>{event.publication_status === "pending" ? <div className="admin-row__actions"><button type="button" onClick={() => updateEvent(event.id, "published")} disabled={busy === `event-${event.id}`}><Check size={15}/> Publish</button><button type="button" onClick={() => updateEvent(event.id, "rejected")} disabled={busy === `event-${event.id}`}><X size={15}/> Reject</button></div> : <span className={`admin-row__reviewed admin-row__reviewed--${event.publication_status}`}>{event.publication_status === "published" ? <><Check size={16}/> Published to calendar</> : <><X size={16}/> Submission rejected</>}</span>}</article>)}</div>}
      </section>
    </section>
    <SiteFooter />
  </main>;
}
