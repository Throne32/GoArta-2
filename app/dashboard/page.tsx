"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, Check, CheckCircle2, Eye, ImagePlus, MapPin, Pencil, Save, Send, Sparkles, Trash2, X } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { useAuth } from "@/components/AuthContext";
import { supabaseClient } from "@/lib/supabaseClient";

type EventDraft = { title: string; date: string; time: string; venue: string; category: string; description: string; image: string; price: string; capacity: string };
type OrganizerEvent = {
  id: string;
  title: string;
  description: string;
  date_range: string;
  venue_name: string;
  image_url: string | null;
  categories: string[] | null;
  capacity: number | null;
  ticket_options: Array<{ type?: string; price?: number; description?: string }> | null;
  publication_status: "draft" | "pending" | "published" | "rejected";
  status: "Upcoming" | "Past" | "Cancelled";
  created_at: string;
};
type ReservationEvent = { id: string; title: string; organizer_id: string; date_range: string };
type OrganizerReservation = { id: string; event_id: string; guest_count: number; status: "requested" | "confirmed" | "cancelled" | "declined"; created_at: string; guest_name?: string; event: ReservationEvent | ReservationEvent[] | null };
type ReservationGuestName = { reservation_id: string; guest_name: string };
type EventSeatCount = { event_id: string; confirmed_seats: number; pending_seats: number };
const emptyDraft: EventDraft = { title: "", date: "", time: "", venue: "", category: "Heritage recital", description: "", image: "", price: "", capacity: "" };
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90);

export default function OrganizerStudioPage() {
  const { user, isLoading } = useAuth();
  const [draft, setDraft] = useState<EventDraft>(emptyDraft);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventBusy, setEventBusy] = useState("");
  const [myEvents, setMyEvents] = useState<OrganizerEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [reservations, setReservations] = useState<OrganizerReservation[]>([]);
  const [reservationsLoading, setReservationsLoading] = useState(true);
  const [reservationBusy, setReservationBusy] = useState("");
  const [seatCounts, setSeatCounts] = useState<Record<string, EventSeatCount>>({});
  const [seatCountsLoading, setSeatCountsLoading] = useState(true);
  const [seatCountsError, setSeatCountsError] = useState(false);
  const previewImage = useMemo(() => draft.image || "/image.png", [draft.image]);
  const update = (field: keyof EventDraft, value: string) => setDraft((current) => ({ ...current, [field]: value }));

  useEffect(() => {
    const loadEvents = async () => {
      if (!user || (user.role !== "organizer" && user.role !== "admin")) { setEventsLoading(false); return; }
      setEventsLoading(true);
      const { data } = await supabaseClient.from("events").select("id,title,description,date_range,venue_name,image_url,categories,capacity,ticket_options,publication_status,status,created_at").eq("organizer_id", user.id).order("created_at", { ascending: false });
      setMyEvents((data || []) as OrganizerEvent[]);
      setEventsLoading(false);
    };
    void loadEvents();
  }, [user]);

  useEffect(() => {
    const loadReservations = async () => {
      if (!user || (user.role !== "organizer" && user.role !== "admin")) { setReservationsLoading(false); return; }
      setReservationsLoading(true);
      const { data, error } = await supabaseClient
        .from("reservations")
        .select("id,event_id,guest_count,status,created_at,event:events!inner(id,title,organizer_id,date_range)")
        .eq("event.organizer_id", user.id)
        .order("created_at", { ascending: false });
      if (!error) {
        const { data: guests } = await supabaseClient.rpc("organizer_reservation_guest_names");
        const guestNames = new Map<string, string>(((guests || []) as ReservationGuestName[]).map((guest) => [guest.reservation_id, guest.guest_name]));
        setReservations(((data || []) as OrganizerReservation[]).map((reservation) => ({
          ...reservation,
          guest_name: guestNames.get(reservation.id) || `Guest #${reservation.id.slice(0, 8)}`,
        })));
      }
      setReservationsLoading(false);
    };
    void loadReservations();
  }, [user]);

  useEffect(() => {
    let active = true;
    const loadSeatCounts = async () => {
      if (!user || (user.role !== "organizer" && user.role !== "admin")) {
        setSeatCountsLoading(false);
        return;
      }
      setSeatCountsLoading(true);
      setSeatCountsError(false);
      const { data, error } = await supabaseClient.rpc("organizer_event_seat_counts");
      if (!active) return;
      if (error) {
        setSeatCountsError(true);
      } else {
        setSeatCounts(Object.fromEntries(((data || []) as EventSeatCount[]).map((count) => [count.event_id, count])));
      }
      setSeatCountsLoading(false);
    };
    void loadSeatCounts();
    return () => { active = false; };
  }, [user]);

  const updateReservation = async (id: string, reservationStatus: "confirmed" | "declined") => {
    setReservationBusy(id); setMessage("");
    const { data, error } = await supabaseClient.from("reservations").update({ status: reservationStatus }).eq("id", id).select("status").single();
    if (error) { setStatus("error"); setMessage(error.message); }
    else {
      const reservation = reservations.find((item) => item.id === id);
      setReservations((current) => current.map((reservation) => reservation.id === id ? { ...reservation, status: data.status } : reservation));
      if (reservation) setSeatCounts((current) => {
        const count = current[reservation.event_id];
        if (!count) return current;
        return { ...current, [reservation.event_id]: {
          ...count,
          confirmed_seats: count.confirmed_seats + (reservationStatus === "confirmed" ? reservation.guest_count : 0),
          pending_seats: Math.max(0, count.pending_seats - reservation.guest_count),
        } };
      });
      setStatus("saved"); setMessage(`Seat request ${reservationStatus}.`);
    }
    setReservationBusy("");
  };

  const deleteEvent = async (event: OrganizerEvent) => {
    if (!user || !["draft", "rejected"].includes(event.publication_status)) return;
    if (!window.confirm(`Delete “${event.title}”? This only removes the unpublished event and cannot be undone.`)) return;
    setEventBusy(event.id); setMessage("");
    const { data, error } = await supabaseClient.from("events").delete().eq("id", event.id).eq("organizer_id", user.id).in("publication_status", ["draft", "rejected"]).select("id").maybeSingle();
    if (error || !data) { setStatus("error"); setMessage(error?.message || "This event could not be deleted. Refresh and try again."); }
    else {
      setMyEvents((current) => current.filter((item) => item.id !== event.id));
      if (editingEventId === event.id) cancelEditing();
      setStatus("saved"); setMessage("Unpublished event deleted.");
    }
    setEventBusy("");
  };

  const cancelEvent = async (event: OrganizerEvent) => {
    if (!user || event.publication_status !== "published" || event.status !== "Upcoming") return;
    if (!window.confirm(`Cancel “${event.title}”? It will leave the upcoming calendar, while reservation history is kept.`)) return;
    setEventBusy(event.id); setMessage("");
    const { data, error } = await supabaseClient.from("events").update({ status: "Cancelled" }).eq("id", event.id).eq("organizer_id", user.id).eq("publication_status", "published").eq("status", "Upcoming").select("id").maybeSingle();
    if (error || !data) { setStatus("error"); setMessage(error?.message || "This event could not be cancelled. Refresh and try again."); }
    else {
      setMyEvents((current) => current.map((item) => item.id === event.id ? { ...item, status: "Cancelled" } : item));
      setStatus("saved"); setMessage("Event cancelled. Its reservation history has been kept.");
    }
    setEventBusy("");
  };

  const saveEvent = async (publicationStatus: "draft" | "pending") => {
    setStatus("saving"); setMessage("");
    try {
      if (!user) throw new Error("Sign in before saving an event.");
      const startsAt = draft.date && draft.time ? new Date(`${draft.date}T${draft.time}`).toISOString() : null;
      const eventValues = {
        organizer_id: user.id,
        title: draft.title.trim(),
        description: draft.description.trim(),
        date_range: `${draft.date} · ${draft.time}`,
        starts_at: startsAt,
        image_url: draft.image || "/image.png",
        categories: [draft.category],
        venue_name: draft.venue.trim(),
        entry_type: "Reservation",
        capacity: draft.capacity ? Number(draft.capacity) : null,
        publication_status: publicationStatus,
        status: "Upcoming",
        ticket_options: draft.price ? [{ type: "General", price: Number(draft.price), description: "Event entry" }] : [],
      };
      const query = editingEventId
        ? supabaseClient.from("events").update(eventValues).eq("id", editingEventId).eq("organizer_id", user.id)
        : supabaseClient.from("events").insert({ ...eventValues, slug: `${slugify(draft.title)}-${crypto.randomUUID().slice(0, 8)}` });
      const { data: savedEvent, error } = await query.select("id,title,description,date_range,venue_name,image_url,categories,capacity,ticket_options,publication_status,status,created_at").single();
      if (error) throw error;
      setMyEvents((current) => editingEventId ? current.map((item) => item.id === editingEventId ? savedEvent as OrganizerEvent : item) : [savedEvent as OrganizerEvent, ...current]);
      setStatus("saved");
      setMessage(publicationStatus === "draft" ? "Draft saved securely to your account." : "Event submitted for review.");
      if (publicationStatus === "pending") { setDraft(emptyDraft); setEditingEventId(null); }
    } catch (error) {
      setStatus("error"); setMessage(error instanceof Error ? error.message : "Unable to save this event.");
    }
  };

  const submit = async (event: FormEvent) => { event.preventDefault(); await saveEvent("pending"); };
  const editEvent = (event: OrganizerEvent) => {
    const [date = "", time = ""] = event.date_range.split(" · ");
    const firstTicket = event.ticket_options?.[0];
    setDraft({
      title: event.title,
      date,
      time,
      venue: event.venue_name,
      category: event.categories?.[0] || "Heritage recital",
      description: event.description,
      image: event.image_url || "",
      price: typeof firstTicket?.price === "number" ? String(firstTicket.price) : "",
      capacity: event.capacity ? String(event.capacity) : "",
    });
    setEditingEventId(event.id);
    setStatus("idle");
    setMessage("Editing this draft. Save it or submit it when ready.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const cancelEditing = () => {
    setEditingEventId(null);
    setDraft(emptyDraft);
    setStatus("idle");
    setMessage("");
  };
  const uploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) { setStatus("error"); setMessage("Choose a JPG, PNG or WebP image under 5 MB."); return; }
    setUploading(true); setMessage("");
    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${user.id}/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabaseClient.storage.from("event-images").upload(path, file, { upsert: false });
    if (error) { setStatus("error"); setMessage(error.message); }
    else { const { data } = supabaseClient.storage.from("event-images").getPublicUrl(path); update("image", data.publicUrl); setMessage("Cover image uploaded."); setStatus("saved"); }
    setUploading(false);
  };

  if (isLoading) return <main className="goarta-page studio-page"><SiteHeader /><div className="empty-state"><h2>Opening Organizer Studio…</h2></div></main>;
  if (!user) return <main className="goarta-page studio-page"><SiteHeader /><div className="empty-state"><span>Organizer access</span><h2>Sign in to manage events.</h2><p>Your drafts and event submissions are tied to your account.</p><Link className="primary-button" href="/login">Sign in</Link></div><SiteFooter /></main>;
  if (user.role !== "organizer" && user.role !== "admin") return <main className="goarta-page studio-page"><SiteHeader /><div className="empty-state"><span>Organizer access</span><h2>Your organizer role is not active yet.</h2><p>An administrator must change your profile role to organizer before you can publish events.</p><Link className="primary-button" href="/events">Browse events</Link></div><SiteFooter /></main>;

  return (
    <main className="goarta-page studio-page">
      <SiteHeader />
      <section className="studio-banner"><div className="page-shell studio-banner__inner"><div><p className="eyebrow">{user.role === "admin" ? "Administrator · Event Studio" : "Organizer Studio"}</p><h1>Bring a cultural gathering to GoArta.</h1><p>Share the practical details and the story behind the event. You can review the public card as you write.</p></div><div className="studio-user"><span>{`${user.fname || (user.role === "admin" ? "Administrator" : "Organizer")} ${user.lname || ""}`}</span><small>{user.email}</small></div></div></section>
      <section className="page-shell studio-layout">
        <form className="studio-form" onSubmit={submit}>
          <div className="studio-section-heading"><span>01</span><div><h2>Essential details</h2><p>Make the event easy to understand at a glance.</p></div></div>
          <label>Event title<input value={draft.title} onChange={(event) => update("title", event.target.value)} placeholder="e.g. Mandó at the village courtyard" required minLength={4} maxLength={140} /></label>
          <div className="form-grid"><label>Date<input type="date" value={draft.date} onChange={(event) => update("date", event.target.value)} required /></label><label>Start time<input type="time" value={draft.time} onChange={(event) => update("time", event.target.value)} required /></label></div>
          <div className="form-grid"><label>Venue<input value={draft.venue} onChange={(event) => update("venue", event.target.value)} placeholder="Venue and village" required minLength={3} maxLength={180} /></label><label>Category<select value={draft.category} onChange={(event) => update("category", event.target.value)}><option>Heritage recital</option><option>Culinary workshop</option><option>Architecture walk</option><option>Cultural journey</option><option>Village festival</option></select></label></div>
          <div className="studio-section-heading"><span>02</span><div><h2>Tell the cultural story</h2><p>Explain what guests will experience and why it matters.</p></div></div>
          <label>Description<textarea value={draft.description} onChange={(event) => update("description", event.target.value)} placeholder="Describe the atmosphere, hosts, cultural context and what guests should expect…" rows={6} required minLength={20} maxLength={1200} /><small>{draft.description.length}/1200 characters</small></label>
          <label>Cover image<div className="studio-upload"><ImagePlus size={19}/><span>{uploading ? "Uploading…" : draft.image ? "Replace uploaded image" : "Upload JPG, PNG or WebP"}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadImage} disabled={uploading}/></div><small>Maximum 5 MB. Only upload photographs you have permission to use.</small></label>
          <div className="studio-section-heading"><span>03</span><div><h2>Entry & capacity</h2><p>Keep attendance comfortable for the place and hosts.</p></div></div>
          <div className="form-grid"><label>Price per guest (₹)<input type="number" min="0" value={draft.price} onChange={(event) => update("price", event.target.value)} placeholder="1200" /></label><label>Guest capacity<input type="number" min="1" max="10000" value={draft.capacity} onChange={(event) => update("capacity", event.target.value)} placeholder="24" /></label></div>
          {editingEventId && <div className="studio-editing-note"><Pencil size={16}/><span>You are editing an existing draft.</span><button type="button" onClick={cancelEditing}>Cancel editing</button></div>}
          {message && <p className={`form-message form-message--${status === "saved" ? "success" : status === "error" ? "error" : "info"}`} role="status">{message}</p>}
          <div className="studio-actions"><button type="button" className="secondary-button" onClick={() => saveEvent("draft")} disabled={status === "saving"}><Save size={17}/> {editingEventId ? "Update draft" : "Save draft"}</button><button type="submit" className="primary-button primary-button--sand" disabled={status === "saving" || uploading}>{status === "saving" ? "Saving…" : editingEventId ? "Update & submit" : "Submit for review"}<Send size={17}/></button></div>
        </form>
        <aside className="studio-preview"><div className="studio-preview__bar"><span><Eye size={17}/> Live preview</span><small>Event card</small></div><div className="studio-preview__card"><div className="studio-preview__image" style={{ backgroundImage: `linear-gradient(0deg, rgba(13,19,56,.9), rgba(13,19,56,.05)), url("${previewImage}")` }}><span>{draft.category}</span></div><div className="studio-preview__body"><p>{draft.date || "Event date"} {draft.time && `· ${draft.time}`}</p><h3>{draft.title || "Your event title appears here"}</h3><span><MapPin size={15}/>{draft.venue || "Venue, Goa"}</span><div className="studio-preview__meta"><span><CalendarDays size={15}/>{draft.capacity ? `${draft.capacity} guests` : "Intimate capacity"}</span><strong>{draft.price ? `₹${Number(draft.price).toLocaleString("en-IN")}` : "Price TBD"}</strong></div></div></div><div className="studio-guidance"><Sparkles size={20}/><div><h3>Review before submitting</h3><p>Submitted events remain pending until an administrator approves them for the public calendar.</p></div></div><div className="studio-checks"><span><CheckCircle2 size={17}/> {user.role === "admin" ? "Administrator access" : "Authenticated organizer"}</span><span><CheckCircle2 size={17}/> Secure image storage</span><span><CheckCircle2 size={17}/> Moderated publishing</span></div></aside>
      </section>
      <section className="page-shell organizer-events">
        <div className="account-heading"><div><p className="eyebrow eyebrow--dark">Your event desk</p><h2>Drafts and submissions</h2></div><CalendarDays size={34}/></div>
        {message && <p className={`form-message form-message--${status === "saved" ? "success" : status === "error" ? "error" : "info"}`} role={status === "error" ? "alert" : "status"}>{message}</p>}
        {eventsLoading ? <div className="account-loading">Loading your events…</div> : myEvents.length === 0 ? <div className="account-empty"><h3>No events created yet.</h3><p>Your drafts and review submissions will appear here.</p></div> : <div className="organizer-event-list">{myEvents.map((event) => <article className="organizer-event-row" key={event.id}><div><span className={`status-chip status-chip--${event.status === "Cancelled" ? "rejected" : event.publication_status}`}>{event.status === "Cancelled" ? "cancelled" : event.publication_status}</span><h3>{event.title}</h3><p>{event.date_range} · {event.venue_name}</p>{event.publication_status === "published" && event.status !== "Cancelled" && (seatCountsLoading ? <p className="organizer-seat-stats-note">Loading seat totals…</p> : seatCountsError ? <p className="organizer-seat-stats-note" role="status">Seat totals unavailable. Refresh to retry.</p> : <div className="organizer-seat-stats" aria-label={`Seat totals for ${event.title}`}><span><strong>{seatCounts[event.id]?.confirmed_seats ?? 0}</strong> confirmed seats</span><span><strong>{seatCounts[event.id]?.pending_seats ?? 0}</strong> pending seats</span>{event.capacity && <span className="organizer-seat-stats__capacity"><strong>{event.capacity}</strong> capacity</span>}</div>)}</div>{event.publication_status === "draft" || event.publication_status === "rejected" ? <div className="organizer-event-actions"><button type="button" className="organizer-edit-button" onClick={() => editEvent(event)}><Pencil size={15}/> Edit {event.publication_status === "rejected" ? "& resubmit" : "draft"}</button><button type="button" className="organizer-edit-button organizer-delete-button" onClick={() => void deleteEvent(event)} disabled={eventBusy === event.id}><Trash2 size={15}/>{eventBusy === event.id ? "Deleting…" : "Delete"}</button></div> : event.publication_status === "published" && event.status === "Upcoming" ? <button type="button" className="organizer-edit-button organizer-delete-button" onClick={() => void cancelEvent(event)} disabled={eventBusy === event.id}>{eventBusy === event.id ? "Cancelling…" : "Cancel event"}</button> : <span>{event.status === "Cancelled" ? "Cancelled gathering" : "Awaiting review"}</span>}</article>)}</div>}
      </section>
      <section className="page-shell organizer-reservations">
        <div className="account-heading"><div><p className="eyebrow eyebrow--dark">Guest coordination</p><h2>Seat requests</h2></div><CheckCircle2 size={34}/></div>
        {reservationsLoading ? <div className="account-loading">Loading seat requests…</div> : reservations.length === 0 ? <div className="account-empty"><h3>No seat requests yet.</h3><p>Requests for your published gatherings will appear here.</p></div> : <div className="organizer-event-list">{reservations.map((reservation) => {
          const event = Array.isArray(reservation.event) ? reservation.event[0] : reservation.event;
          if (!event) return null;
          return <article className="organizer-event-row" key={reservation.id}><div><span className={`status-chip status-chip--${reservation.status === "confirmed" ? "published" : reservation.status === "cancelled" || reservation.status === "declined" ? "rejected" : "pending"}`}>{reservation.status}</span><h3>{event.title}</h3><p className="reservation-guest-name">Requested by <strong>{reservation.guest_name}</strong></p><p>{event.date_range} · {reservation.guest_count} {reservation.guest_count === 1 ? "guest" : "guests"}</p></div>{reservation.status === "requested" ? <div className="admin-row__actions"><button type="button" onClick={() => void updateReservation(reservation.id, "confirmed")} disabled={reservationBusy === reservation.id}><Check size={15}/> Confirm</button><button type="button" onClick={() => void updateReservation(reservation.id, "declined")} disabled={reservationBusy === reservation.id}><X size={15}/> Decline</button></div> : <span>{reservation.status === "confirmed" ? "Guest can see the confirmation in My Account" : reservation.status === "declined" ? "Guest can see the decline in My Account" : "Request closed"}</span>}</article>;
        })}</div>}
      </section>
      <SiteFooter />
    </main>
  );
}
