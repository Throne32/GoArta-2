import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin, Sparkles } from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/SiteChrome";
import MotionReveal from "@/components/MotionReveal";

const events = [
  { type: "Heritage recital", date: "Friday, 28 March · 7:30 PM", title: "Night of Fado & Mandó in a Salcete courtyard", place: "Casa dos Silva · Salcete", image: "/image.png" },
  { type: "Culinary archive", date: "Saturday · 5:00 PM", title: "Chouriço & toddy vinegar with village cooks", place: "Raia village cellars", image: "/carnival festival.png" },
  { type: "Community walk", date: "Sunday · 6:15 PM", title: "Walking the balcões of Fontainhas at twilight", place: "Panaji old quarter", image: "/party_image.png" },
];

export default function Home() {
  return (
    <main className="goarta-page">
      <SiteHeader />
      <section className="sunset-hero">
        <div className="sunset-hero__glow" aria-hidden="true" />
        <div className="page-shell sunset-hero__grid">
          <MotionReveal className="sunset-hero__copy">
            <p className="eyebrow">Dispatch no. 49 · Dusk to night archive</p>
            <h1>Find your Goa,<span>after the sun dips.</span></h1>
            <p className="hero-copy">When the afternoon gives way to coastal twilight, living Goan heritage, intimate music, village kitchens and old gathering grounds come alive.</p>
            <Link href="/events" className="primary-button">Explore Goa <ArrowRight size={18} aria-hidden="true" /></Link>
            <div className="hero-meta" aria-label="Coverage information"><span>Village-led stories</span><span>Seasonal rhythm</span><span>Across Goa</span></div>
          </MotionReveal>
          <MotionReveal className="sunset-hero__visual" delay={140}>
            <div className="hero-image-frame">
              <Image src="/image.png" alt="Performers celebrating a traditional Goan festival" fill priority sizes="(max-width: 768px) 100vw, 48vw" className="hero-image" />
              <div className="hero-image__wash" />
              <div className="hero-image__caption"><span>Living archive</span><strong>Culture in motion</strong><small><MapPin size={14} /> Across Goa</small></div>
            </div>
            <div className="orbit-dot orbit-dot--one" aria-hidden="true" /><div className="orbit-dot orbit-dot--two" aria-hidden="true" />
          </MotionReveal>
        </div>
      </section>

      <section className="section section--shell" id="happenings">
        <div className="page-shell">
          <MotionReveal className="section-heading"><div><p className="eyebrow eyebrow--dark">Seasonal happenings</p><h2>Happening around Goa</h2></div><p>Intimate gatherings, workshops and walks chosen for cultural depth.</p></MotionReveal>
          <div className="event-editorial-grid">
            {events.map((event, index) => (
              <MotionReveal key={event.title} delay={index * 90} className={index === 0 ? "event-story event-story--featured" : "event-story"}>
                <Link href="/events" className="event-story__link">
                  <div className="event-story__media"><Image src={event.image} alt="" fill sizes="(max-width: 768px) 100vw, 50vw" /></div>
                  <div className="event-story__body"><p className="event-story__type">{event.type}</p><p className="event-story__date">{event.date}</p><h3>{event.title}</h3><p className="event-story__place"><MapPin size={15} /> {event.place}</p><span className="text-link">View details <ArrowRight size={16} /></span></div>
                </Link>
              </MotionReveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section itinerary-callout" id="companion">
        <div className="page-shell itinerary-callout__grid">
          <MotionReveal className="itinerary-copy"><p className="eyebrow">Intelligent cultural companion</p><h2>Let GoArta plan the rhythm.</h2><p>Describe the Goa you want to feel. We&apos;ll shape a thoughtful route around your time, interests and the pace of each place.</p><div className="prompt-preview"><Sparkles size={18} aria-hidden="true" /><span>An acoustic evening in Salcete followed by local food...</span></div><Link href="/ai-itinerary" className="primary-button primary-button--sand">Plan my trip <ArrowRight size={18} /></Link></MotionReveal>
          <MotionReveal className="itinerary-visual" delay={120}><div className="itinerary-visual__ring" aria-hidden="true" /><Image src="/itinerary.png" alt="AI travel planning illustration" width={620} height={620} /></MotionReveal>
        </div>
      </section>

      <section className="section section--shell" id="about">
        <div className="page-shell why-goarta"><MotionReveal><p className="eyebrow eyebrow--dark">Why GoArta</p><h2>More connected to the Goa that lives here.</h2></MotionReveal><MotionReveal delay={100}><p>GoArta helps locals and travellers experience Goa beyond the beaches by bringing its festivals, food, music, art and heritage into one thoughtful guide. We listen to local voices so every journey feels personal, respectful and connected to the people keeping Goan culture alive.</p><Link href="/events" className="text-link text-link--dark">Browse the cultural calendar <ArrowRight size={16} /></Link></MotionReveal></div>
      </section>
      <SiteFooter />
    </main>
  );
}
