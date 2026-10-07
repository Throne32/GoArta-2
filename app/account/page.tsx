"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, MapPin, TicketCheck, X } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import { useAuth } from "@/components/AuthContext";
import { supabaseClient } from "@/lib/supabaseClient";

type ReservationEvent = { id: string; title: string; date_range: string; venue_name: string | null; image_url: string | null; slug: string; status: "Upcoming" | "Past" | "Cancelled" };
type Reservation = { id: string; guest_count: number; status: "requested" | "confirmed" | "cancelled" | "declined"; created_at: string; event: ReservationEvent | ReservationEvent[] | null };

export default function AccountPage() {
  const { user, isLoading } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loadingReservations, setLoadingReservations] = useState(true);
  const [message, setMessage] = useState("");
  const [cancellingId, setCancellingId] = useState("");

  useEffect(() => {
    const load = async () => {
      if (!user) { setLoadingReservations(false); return; }
      setLoadingReservations(true);
      const { data, error } = await supabaseClient
        .from("reservations")
        .select("id,guest_count,status,created_at,event:events(id,title,date_range,venue_name,image_url,slug,status)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) setMessage(error.message);
      else setReservations((data || []) as Reservation[]);
      setLoadingReservations(false);
    };
    void load();
  }, [user]);

  const cancelReservation = async (reservation: Reservation) => {
    if (!user || !["requested", "confirmed"].includes(reservation.status)) return;
    if (!window.confirm("Cancel this seat request? The organizer will see it as cancelled.")) return;
    setCancellingId(reservation.id); setMessage("");
    const { data, error } = await supabaseClient.from("reservations")
      .update({ status: "cancelled" })
      .eq("id", reservation.id)
      .eq("user_id", user.id)
      .eq("status", reservation.status)
      .select("id,status")
      .maybeSingle();
    if (error || !data) setMessage(error?.message || "This reservation has changed. Refresh and try again.");
    else setReservations((current) => current.map((item) => item.id === reservation.id ? { ...item, status: "cancelled" } : item));
    setCancellingId("");
  };

  if (isLoading) return <main className="goarta-page account-page"><SiteHeader /><div className="empty-state"><h2>Opening your GoArta account…</h2></div></main>;
  if (!user) return <main className="goarta-page account-page"><SiteHeader /><div className="empty-state"><span>Member account</span><h2>Sign in to see your journeys.</h2><Link className="primary-button" href="/login">Sign in</Link></div><SiteFooter /></main>;

  return <main className="goarta-page account-page">
    <SiteHeader />
    <section className="account-hero"><div className="page-shell"><p className="eyebrow">Your GoArta</p><h1>Gatherings you are<br/>planning to join.</h1><p>{user.email} · <span>{user.role || "traveler"}</span></p></div></section>
    <section className="page-shell account-content">
      <div className="account-heading"><div><p className="eyebrow eyebrow--dark">Seat requests</p><h2>Your reservations</h2></div><TicketCheck size={34}/></div>
      {message && <p className="form-message form-message--error" role="alert">{message}</p>}
      {loadingReservations ? <div className="account-loading">Loading your reservations…</div> : reservations.length === 0 ? <div className="account-empty"><h3>No seat requests yet.</h3><p>When you request a place at a gathering, it will appear here.</p><Link href="/events" className="primary-button">Explore events</Link></div> : <div className="reservation-list">{reservations.map((reservation) => {
        const event = Array.isArray(reservation.event) ? reservation.event[0] : reservation.event;
        if (!event) return null;
        return <article className="reservation-card" key={reservation.id}><div className="reservation-card__image" style={{backgroundImage:`url("${event.image_url || "/image.png"}")`}}/><div className="reservation-card__body"><span className={`status-chip status-chip--${reservation.status === "confirmed" ? "published" : reservation.status === "cancelled" || reservation.status === "declined" ? "rejected" : "pending"}`}>{reservation.status}</span><h3>{event.title}</h3>{event.status === "Cancelled" && <p className="reservation-card__notice" role="status">This gathering has been cancelled by the organizer. Contact the organizer about any existing reservation.</p>}{reservation.status === "declined" && <p className="reservation-card__notice" role="status">The organizer declined this seat request. You do not have a place reserved for this gathering.</p>}<p><CalendarDays size={16}/>{event.date_range}</p><p><MapPin size={16}/>{event.venue_name || "Goa"}</p><div className="reservation-card__footer"><strong>{reservation.guest_count} {reservation.guest_count === 1 ? "guest" : "guests"}</strong>{event.status !== "Cancelled" && <Link href={`/events/${event.slug}`}>View event</Link>}</div>{["requested", "confirmed"].includes(reservation.status) && <button type="button" className="reservation-cancel-button" onClick={() => void cancelReservation(reservation)} disabled={cancellingId === reservation.id} aria-label={`Cancel reservation for ${event.title}`}><X size={16}/>{cancellingId === reservation.id ? "Cancelling…" : "Cancel reservation"}</button>}</div></article>;
      })}</div>}
    </section>
    <SiteFooter />
  </main>;
}
