"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays, Check, MapPin, Minus, Plus, Share2 } from "lucide-react";
import { GoArtaEvent, sampleEvents, slugifyEvent } from "@/lib/eventSamples";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import MotionReveal from "@/components/MotionReveal";
import { useAuth } from "@/components/AuthContext";
import { supabaseClient } from "@/lib/supabaseClient";
import PaymentCheckout from "@/components/PaymentCheckout";

type ReservationStatus = "requested" | "confirmed" | "cancelled" | "declined";

export default function EventDetailsExperience({ slug }: { slug: string }) {
  const [events, setEvents] = useState<GoArtaEvent[]>(sampleEvents);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [guests, setGuests] = useState(2);
  const [reserveStatus, setReserveStatus] = useState("");
  const [currentReservationStatus, setCurrentReservationStatus] = useState<ReservationStatus | null>(null);
  const [checkingReservation, setCheckingReservation] = useState(false);
  const [requestingSeats, setRequestingSeats] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const { user } = useAuth();

  useEffect(() => {
    const requestedGuests = Number(new URLSearchParams(window.location.search).get("guests"));
    if (Number.isInteger(requestedGuests) && requestedGuests >= 1 && requestedGuests <= 8) setGuests(requestedGuests);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabaseClient
        .from("events")
        .select("*")
        .eq("publication_status", "published")
        .order("starts_at", { ascending: true, nullsFirst: false });
      if (!error && data?.length) setEvents(data as GoArtaEvent[]);
      setLoadingEvents(false);
    };
    void load();
  }, []);

  const matchingEvent = useMemo(() => events.find((item) => item.slug === slug || slugifyEvent(item.title) === slug), [events, slug]);
  const reservationEventId = matchingEvent?.id;
  useEffect(() => {
    let active = true;
    setCurrentReservationStatus(null);
    if (!user?.id || !reservationEventId || !/^[0-9a-f-]{36}$/i.test(reservationEventId)) {
      setCheckingReservation(false);
      return;
    }
    setCheckingReservation(true);
    void supabaseClient.from("reservations").select("status,guest_count")
      .eq("event_id", reservationEventId).eq("user_id", user.id).maybeSingle()
      .then(({ data }) => {
        if (active) {
          setCurrentReservationStatus((data?.status as ReservationStatus | undefined) || null);
          if (data?.guest_count) setGuests(data.guest_count);
          setCheckingReservation(false);
        }
      });
    return () => { active = false; };
  }, [user?.id, reservationEventId]);
  const event = matchingEvent || sampleEvents[0];
  const publishedEvent = event.publication_status === "published" && /^[0-9a-f-]{36}$/i.test(event.id);
  const bookingOpen = publishedEvent && event.status === "Upcoming" && !!event.starts_at && Date.parse(event.starts_at) > now;
  const guestsLocked = requestingSeats || checkingReservation || !bookingOpen || ["requested", "confirmed"].includes(currentReservationStatus || "");
  const price = event.ticket_options?.[0]?.price ?? 0;
  const related = events.filter((item) => item.title !== event.title && item.status === "Upcoming" && !!item.starts_at && Date.parse(item.starts_at) > now).slice(0, 3);
  const requestSeats = async () => {
    if (!bookingOpen) { setReserveStatus("Bookings are closed for this gathering."); return; }
    if (!user) {
      const returnTo = `${window.location.pathname}?guests=${guests}`;
      window.location.assign(`/login?next=${encodeURIComponent(returnTo)}`);
      return;
    }
    setRequestingSeats(true);
    setReserveStatus("Requesting seats…");
    const { error } = await supabaseClient.from("reservations").upsert({ event_id: event.id, user_id: user.id, guest_count: guests, status: "requested" }, { onConflict: "event_id,user_id" });
    setReserveStatus(error ? error.message : "Seat request received. The organizer will confirm it.");
    if (!error) setCurrentReservationStatus("requested");
    setRequestingSeats(false);
  };

  if (!matchingEvent) return <main className="goarta-page goarta-page--night"><SiteHeader /><div className="page-shell empty-state"><span>{loadingEvents ? "Opening gathering" : "Gathering unavailable"}</span><h1>{loadingEvents ? "Finding your event…" : "We couldn't find this gathering."}</h1>{!loadingEvents && <Link href="/events" className="primary-button primary-button--sand">Explore events</Link>}</div><SiteFooter /></main>;

  return (
    <main className="goarta-page goarta-page--night">
      <SiteHeader />
      <div className="page-shell event-detail-page">
        <Link href="/events" className="back-link"><ArrowLeft size={17} /> Back to events</Link>
        <MotionReveal className="event-detail-hero">
          <div className="event-detail-hero__media" style={{ backgroundImage: `linear-gradient(0deg, rgba(13,19,56,.88), rgba(13,19,56,.05)), url("${event.image_url || "/image.png"}")` }}><span>{event.categories?.[0] || "Cultural gathering"}</span></div>
          <div className="event-detail-hero__copy"><p className="eyebrow">A GoArta cultural gathering</p><h1>{event.title}</h1><div className="event-meta event-meta--large"><span><CalendarDays size={18} />{event.date_range}</span><span><MapPin size={18} />{event.venue_name || "Goa"}</span></div><p>{event.description}</p></div>
        </MotionReveal>

        <div className="event-detail-layout">
          <div className="event-detail-story">
            <MotionReveal><p className="eyebrow">About the gathering</p><h2>An evening shaped by place, people and sound.</h2><p>{event.description} The experience is paced slowly, leaving time for conversation and for the character of the venue to unfold.</p><blockquote>“Come with curiosity, leave with a story that belongs to the place.”</blockquote></MotionReveal>
            <MotionReveal className="event-timeline" delay={90}><h2>Evening rhythm</h2>{[["07:30 PM","Welcome in the courtyard"],["08:00 PM","Stories, music and first movement"],["08:50 PM","Hearth intermission"],["09:15 PM","Shared closing refrains"]].map(([time,title])=><div key={time}><span>{time}</span><div><small>Program note</small><h3>{title}</h3></div></div>)}</MotionReveal>
            <MotionReveal className="event-notes" delay={120}><h2>Entry, access & host notes</h2><div><article><Check size={20} /><h3>Acoustic care</h3><p>Keep phones silent and photography brief so the gathering can remain present.</p></article><article><Check size={20} /><h3>Accessibility</h3><p>Contact the host after booking for step-free access and seating support.</p></article></div></MotionReveal>
          </div>

          <aside className="booking-card">
            <p className="eyebrow">Preservation seat</p><div className="booking-price">₹{price.toLocaleString("en-IN")}<span>/ guest</span></div><p>{event.ticket_options?.[0]?.description || "Cultural program and hosted refreshments included."}</p><label>Guests</label><div className="guest-stepper"><button type="button" aria-label="Decrease guests" onClick={() => setGuests((value) => Math.max(1, value - 1))} disabled={guestsLocked}><Minus size={17} /></button><strong>{guests}</strong><button type="button" aria-label="Increase guests" onClick={() => setGuests((value) => Math.min(8, value + 1))} disabled={guestsLocked}><Plus size={17} /></button></div><div className="booking-total"><span>Contribution total</span><strong>₹{(price * guests).toLocaleString("en-IN")}</strong></div>
            {!bookingOpen && <div className="booking-decision booking-decision--closed" role="status"><strong>Bookings closed</strong><p>{publishedEvent ? "This gathering has started or is no longer available for new seat requests." : "Reservations open when this gathering is published."}</p></div>}
            {currentReservationStatus === "declined" && <div className="booking-decision booking-decision--declined" role="status"><strong>Seat request declined</strong><p>The organizer was unable to accept your request. You do not have a place reserved for this gathering.</p><Link href="/account">View in My Account</Link></div>}
            <button type="button" className="primary-button primary-button--sand" onClick={requestSeats} disabled={!bookingOpen || checkingReservation || requestingSeats || ["requested", "confirmed", "declined"].includes(currentReservationStatus || "")}>{!bookingOpen ? "Bookings closed" : requestingSeats ? "Requesting…" : checkingReservation ? "Checking request…" : currentReservationStatus === "declined" ? "Request declined" : currentReservationStatus === "confirmed" ? "Seats confirmed" : currentReservationStatus === "requested" ? "Request pending" : "Request seats"} <ArrowRight size={17} /></button><button type="button" className="secondary-button" onClick={() => navigator.share?.({ title: event.title, url: window.location.href })}><Share2 size={17} /> Share gathering</button>{reserveStatus && <p className="booking-status" role="status">{reserveStatus}</p>}
            {bookingOpen && ["requested", "confirmed"].includes(currentReservationStatus || "") && <div className="checkout-entry"><span className="checkout-entry__eyebrow">PAYMENT</span><h3>Continue to checkout</h3><p>Review the total and choose how you would like to pay.</p><button type="button" className="checkout-entry__trigger" onClick={() => setCheckoutOpen(true)} aria-expanded={checkoutOpen} aria-controls="payment-checkout">Open checkout <ArrowRight size={16} /></button></div>}
            {bookingOpen && checkoutOpen && ["requested", "confirmed"].includes(currentReservationStatus || "") && <PaymentCheckout title={event.title} guests={guests} price={price} onClose={() => setCheckoutOpen(false)} />}
            <small>Pending requests hold seats until the organizer confirms or declines them. Requests close when the gathering begins.</small>
          </aside>
        </div>

        <section className="related-events"><div className="event-list-heading"><h2>More cultural gatherings</h2><Link href="/events" className="text-link">View calendar <ArrowRight size={16} /></Link></div><div className="event-catalog">{related.map((item)=><article key={item.title} className="catalog-card"><Link href={`/events/${slugifyEvent(item.title)}`}><div className="catalog-card__image" style={{backgroundImage:`url("${item.image_url || "/image.png"}")`}}><span>{item.categories?.[0]}</span></div><div className="catalog-card__body"><p className="catalog-card__date">{item.date_range}</p><h3>{item.title}</h3><div className="catalog-card__footer"><span><MapPin size={15}/>{item.venue_name || "Goa"}</span><ArrowRight size={18}/></div></div></Link></article>)}</div></section>
      </div>
      <SiteFooter />
    </main>
  );
}
