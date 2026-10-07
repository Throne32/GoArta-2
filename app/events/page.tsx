"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Search, SlidersHorizontal } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import MotionReveal from "@/components/MotionReveal";
import { GoArtaEvent, slugifyEvent } from "@/lib/eventSamples";
import { supabaseClient } from "@/lib/supabaseClient";

const categories = ["All", "Heritage recital", "Culinary workshop", "Architecture walk", "Cultural journey"];

export default function EventsPage() {
  const [events, setEvents] = useState<GoArtaEvent[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data, error } = await supabaseClient
          .from("events")
          .select("*")
          .eq("publication_status", "published")
          .eq("status", "Upcoming")
          .gt("starts_at", new Date().toISOString())
          .order("starts_at", { ascending: true, nullsFirst: false });
        if (error) throw error;
        setEvents((data || []) as GoArtaEvent[]);
      } catch (error) {
        console.error("Unable to load the public event calendar:", error);
        setEvents([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    const needle = search.toLowerCase().trim();
    return events.filter((event) => {
      const matchesText = !needle || `${event.title} ${event.description} ${event.venue_name ?? ""}`.toLowerCase().includes(needle);
      const matchesCategory = category === "All" || event.categories?.some((item) => item.toLowerCase() === category.toLowerCase());
      return matchesText && matchesCategory;
    });
  }, [events, search, category]);

  const featured = filtered[0];
  const remaining = filtered.slice(1);

  return (
    <main className="goarta-page goarta-page--night">
      <SiteHeader />
      <section className="events-intro">
        <div className="page-shell">
          <MotionReveal>
            <p className="eyebrow">Living calendar · Goa</p>
            <h1>Discover events<br />with a sense of place.</h1>
            <p>Gatherings, music, food workshops and village walks across coastal and inland Goa.</p>
          </MotionReveal>
        </div>
      </section>

      <section className="page-shell events-content">
        <MotionReveal className="event-filters">
          <label className="search-field">
            <Search size={19} aria-hidden="true" />
            <span className="sr-only">Search events</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search events or places" />
          </label>
          <div className="filter-row" aria-label="Filter events by category">
            <SlidersHorizontal size={18} aria-hidden="true" />
            {categories.map((item) => (
              <button key={item} type="button" onClick={() => setCategory(item)} className={category === item ? "is-active" : ""}>{item}</button>
            ))}
          </div>
        </MotionReveal>

        {loading ? (
          <div className="event-skeleton-grid" aria-label="Loading events"><div /><div /><div /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><span>No matching gatherings</span><h2>Try a broader search.</h2><p>Clear a filter or search for another place in Goa.</p><button type="button" className="primary-button" onClick={() => { setSearch(""); setCategory("All"); }}>Reset filters</button></div>
        ) : (
          <>
            {featured && (
              <MotionReveal className="featured-event">
                <div className="featured-event__image" style={{ backgroundImage: `linear-gradient(90deg, rgba(13,19,56,.95), rgba(13,19,56,.16)), url("${featured.image_url || "/image.png"}")` }} />
                <div className="featured-event__copy">
                  <p className="event-story__type">Spotlight gathering</p>
                  <div className="event-meta"><span><CalendarDays size={16} />{featured.date_range}</span><span><MapPin size={16} />{featured.venue_name || "Goa"}</span></div>
                  <h2>{featured.title}</h2>
                  <p>{featured.description}</p>
                  <Link href={`/events/${slugifyEvent(featured.title)}`} className="primary-button primary-button--sand">View event <ArrowRight size={17} /></Link>
                </div>
              </MotionReveal>
            )}

            <div className="event-list-heading"><h2>Calendar schedule</h2><span>{filtered.length} upcoming {filtered.length === 1 ? "event" : "events"}</span></div>
            <div className="event-catalog">
              {remaining.map((event, index) => (
                <MotionReveal key={event.id || event.title} delay={index * 70} className="catalog-card">
                  <Link href={`/events/${slugifyEvent(event.title)}`}>
                    <div className="catalog-card__image" style={{ backgroundImage: `url("${event.image_url || "/image.png"}")` }}><span>{event.categories?.[0] || "Cultural event"}</span></div>
                    <div className="catalog-card__body"><p className="catalog-card__date">{event.date_range}</p><h3>{event.title}</h3><p>{event.description}</p><div className="catalog-card__footer"><span><MapPin size={15} />{event.venue_name || "Goa"}</span><ArrowRight size={18} /></div></div>
                  </Link>
                </MotionReveal>
              ))}
            </div>
          </>
        )}
      </section>
      <SiteFooter />
    </main>
  );
}
