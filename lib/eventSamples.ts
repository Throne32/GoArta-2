export type GoArtaEvent = {
  id: string;
  slug?: string;
  title: string;
  date_range: string;
  image_url: string;
  status: "Upcoming" | "Past" | "Cancelled";
  publication_status?: "draft" | "pending" | "published" | "rejected";
  starts_at?: string | null;
  capacity?: number | null;
  categories: string[];
  description: string;
  venue_name?: string;
  entry_type?: string;
  ticket_options?: Array<{ type: string; price: number; description: string }>;
};

export const sampleEvents: GoArtaEvent[] = [
  {
    id: "sample-fado-mando",
    title: "Night of Fado & Mandó at Casa dos Silva",
    date_range: "Friday, 28 March · 7:30 PM",
    image_url: "/image.png",
    status: "Upcoming",
    categories: ["Heritage recital"],
    description: "An intimate evening of Konkani mandó and acoustic fado in a heritage courtyard, accompanied by stories, local food and the warm rhythm of a gathering after dusk.",
    venue_name: "Casa dos Silva Courtyard, Salcete",
    entry_type: "Reservation",
    ticket_options: [{ type: "Preservation seat", price: 1850, description: "Recital, tasting and hearth supper included" }],
  },
  {
    id: "sample-bakery",
    title: "Wood-fired bakery & poi workshop",
    date_range: "Saturday, 29 March · 8:00 AM",
    image_url: "/carnival festival.png",
    status: "Upcoming",
    categories: ["Culinary workshop"],
    description: "Meet village bakers, work with toddy-risen dough and learn the morning rhythm of a traditional Goan bakery.",
    venue_name: "Raia village oven, Salcete",
    entry_type: "Workshop",
    ticket_options: [{ type: "Workshop seat", price: 1200, description: "Ingredients and breakfast included" }],
  },
  {
    id: "sample-fontainhas",
    title: "Walking the balcões of Fontainhas",
    date_range: "Sunday, 30 March · 5:15 PM",
    image_url: "/party_image.png",
    status: "Upcoming",
    categories: ["Architecture walk"],
    description: "A twilight walk through domestic architecture, oyster-shell windows and the social life of the Goan balcão.",
    venue_name: "Fontainhas, Panaji",
    entry_type: "Guided walk",
    ticket_options: [{ type: "Walk pass", price: 950, description: "Small-group guided access" }],
  },
  {
    id: "sample-estuary",
    title: "Estuary sunset hymns & ferry crossing",
    date_range: "Tuesday, 1 April · 6:00 PM",
    image_url: "/image.png",
    status: "Upcoming",
    categories: ["Cultural journey"],
    description: "A slow tidal crossing towards Divar, with Konkani river hymns and a short island walk as the light changes.",
    venue_name: "Divar ferry pier, Tiswadi",
    entry_type: "Journey",
    ticket_options: [{ type: "Journey seat", price: 1400, description: "Ferry and guided island walk included" }],
  },
];

export function slugifyEvent(title: string) {
  return title.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]+/g, "").replace(/--+/g, "-").replace(/^-+|-+$/g, "");
}
