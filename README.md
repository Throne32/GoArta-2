# GoArta

GoArta is a cultural events platform for discovering and sharing living Goan culture. Visitors can explore gatherings, request seats, manage reservations, and ask an AI companion to shape a Goa itinerary. Organizers can create events and coordinate guests, while administrators review submissions before they appear on the public calendar.

## Features

- Responsive sunset-coast homepage with animated transitions
- Upcoming cultural events calendar with search and category filters
- Event detail pages with live availability checks and seat requests
- Reservation statuses: requested, confirmed, declined, and cancelled
- My Account page for viewing and cancelling reservations
- Email/password authentication through Supabase
- Optional Google authentication through Supabase
- Organizer Studio for event creation, editing, image uploads, and review submissions
- Organizer guest coordination with pending seats, confirmed seats, and capacity totals
- Admin Review Desk for publishing or rejecting event submissions
- AI itinerary companion powered by Google Gemini
- Saved AI conversations and itineraries for signed-in users
- Newsletter signup and accessible loading, empty, error, and success states

## User journeys

### Visitors and travelers

1. Browse the homepage and open the Events calendar.
2. Search or filter cultural events.
3. Open an event, choose guest count, and request seats.
4. Sign in when required and return automatically to the event.
5. Track the request in My Account.
6. Cancel a requested or confirmed reservation when needed.
7. Open the AI Itinerary companion to plan a Goa trip.

### Organizers

1. Sign in and activate organizer access.
2. Create a draft in Organizer Studio.
3. Add event details, cultural context, capacity, pricing, and a cover image.
4. Save the draft or submit it for administrator review.
5. Edit and resubmit rejected events.
6. Confirm or decline guest seat requests.
7. Monitor seat totals and cancel a published gathering when necessary.

### Administrators

1. Sign in with an administrator role assigned in Supabase.
2. Open the Review Desk.
3. Review pending event submissions.
4. Publish approved events or reject submissions for revision.

## Technology

- Next.js 15 App Router
- React 19 and TypeScript
- Custom CSS responsive design system
- Framer Motion and Lucide React
- Supabase Auth, PostgreSQL, Row Level Security, Storage, and database functions
- Google Gemini through LangChain for itinerary generation
- Zod for API input validation

Google Stitch was used during visual design exploration. The working interface is implemented in the Next.js components and CSS in this repository.

## Project structure

```text
app/                    Pages and server API routes
components/             Shared UI, auth, event, motion, and itinerary components
lib/                    Supabase clients, auth helpers, and utilities
supabase/migrations/    Database schema, policies, functions, and reservation rules
public/                 Images, animations, illustrations, and static assets
```

## Local setup

### Requirements

- Node.js
- A Supabase project
- A Google Generative AI key for the itinerary service

Install dependencies:

```bash
npm install
```

Copy `.env.example` to `.env.local` and add your project values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
SUPABASE_SECRET_KEY=YOUR_SERVER_ONLY_SUPABASE_SECRET
GOOGLE_API_KEY=YOUR_GOOGLE_GENERATIVE_AI_KEY
GOOGLE_AI_CHAT_MODEL=gemini-3.5-flash-lite
GOOGLE_AI_PLANNING_MODEL=gemini-3.8-flash
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
```

Keep server-only keys out of `NEXT_PUBLIC_*` variables and never commit `.env.local`.

Run the numbered SQL files in `supabase/migrations/` in order in the Supabase SQL Editor. They create the application tables, roles, event publication rules, reservation policies, storage policies, guest-name access, seat-count functions, and capacity protection.

Enable email/password authentication in Supabase. To use Google sign-in, configure the Google provider and callback URL, then set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`.

Start the local app:

```bash
npm run dev -- --port 3010
```

Open [http://localhost:3010](http://localhost:3010).

## Important routes

| Route | Purpose |
|---|---|
| `/` | GoArta homepage |
| `/events` | Public event calendar |
| `/events/[id]` | Event details and seat requests |
| `/ai-itinerary` | AI itinerary companion |
| `/login` and `/signup` | Account access |
| `/account` | Visitor reservations |
| `/organizer/setup` | Organizer activation |
| `/dashboard` | Organizer Studio |
| `/admin` | Administrator Review Desk |
| `/forgot-password` | Password recovery |
| `/auth/update-password` | Set a new password |
| `/docs` | API documentation |

## AI itinerary

The itinerary API uses Google Gemini through LangChain. It loads currently published, upcoming GoArta events from Supabase as live context and instructs the assistant not to invent event names, hosts, prices, availability, or verified claims. Signed-in users can keep conversations and save itineraries in Supabase. Requests are validated with Zod and rate limited per IP address.

## Data and access model

Supabase Row Level Security protects profiles, events, reservations, conversations, messages, itineraries, and uploaded images. Visitors access their own account data, organizers manage their own events and guest requests, and administrators manage event review and publishing. New accounts start as travelers; organizer access is activated through the Organizer Setup flow and administrator access is assigned in Supabase.

## UI reference and account-specific screens

The screenshots below document the implemented UI. Screens that show an account chip, Organizer Studio, or Review Desk are account-specific. GoArta has three application roles:

- **Traveler** — discovers events, requests seats, manages reservations, and uses the AI itinerary companion.
- **Organizer** — creates and submits events, manages event drafts, and confirms or declines guest requests.
- **Administrator** — reviews event submissions and publishes or rejects them. Administrator access is assigned in Supabase.

### Public experience

These screens are available to visitors before signing in.

#### Homepage hero

The homepage introduces GoArta as a guide to living Goan culture. The primary action leads to the event calendar, while the account controls change based on the signed-in role.

![GoArta homepage hero](./docs/screenshots/homepage-hero.png)

#### Seasonal happenings

This section presents the editorial event discovery experience with a featured gathering and supporting cultural stories.

![Seasonal happenings](./docs/screenshots/homepage-happenings.png)

#### AI itinerary introduction

The homepage AI section explains that visitors can describe their interests and receive a culturally focused Goa plan.

![AI itinerary homepage section](./docs/screenshots/homepage-ai-section.png)

#### About and footer

The About section explains GoArta’s purpose and the footer provides navigation, account access, documentation, and newsletter signup.

![About and footer](./docs/screenshots/homepage-about-footer.png)

#### Create account

The public account screen lets a new member create an account with a name, email address, and password, or continue with Google when that provider is enabled. The screen also explains that member access unlocks saved journeys and organizer tools.

![Create account](./docs/screenshots/auth-create-account.png)

#### Sign in

The public sign-in screen supports email/password access, optional Google sign-in, password recovery, and the return-to-event flow for a visitor who began requesting seats before signing in.

![Sign in](./docs/screenshots/auth-sign-in.png)

#### Event calendar

The Events page lets visitors search the live public calendar and filter by cultural category. Only published upcoming events are shown.

![Event calendar](./docs/screenshots/events-calendar.png)

#### Event details

The event page presents the gathering story, date, venue, program rhythm, access notes, guest count, and seat request action.

![Event detail hero](./docs/screenshots/event-detail-hero.png)

#### Reservation decision state

When an organizer declines a request, the event page explains that no place is reserved and links the traveler to My Account.

![Declined seat request](./docs/screenshots/event-declined-request.png)

### AI itinerary screens

#### AI itinerary landing screen

The itinerary page opens with a visual Goa scene, prompt suggestions, and a conversational input. It can be used before signing in; signed-in users can retain their history.

![AI itinerary landing screen](./docs/screenshots/ai-itinerary-home.png)

#### Past conversations

Past Conversations is an account-aware panel. A signed-in traveler can select a saved conversation and continue it. A signed-out visitor sees an empty history state rather than a failed request.

![Past conversations](./docs/screenshots/ai-past-conversations.png)

### Administrator screens

#### Administrator event studio

An administrator has organizer tools as well as review permissions. The role label makes that elevated access visible in the studio.

![Administrator event studio](./docs/screenshots/admin-event-studio.png)

#### Administrator Review Desk

The Review Desk lists event submissions and shows whether each event is pending, published, or rejected. Administrators can publish or reject pending submissions.

![Administrator Review Desk](./docs/screenshots/admin-review-desk.png)

### Traveler screens

#### Traveler account with a requested reservation

The requested state shows the event, guest count, and cancellation action while the organizer’s decision is pending.

![Traveler requested reservation](./docs/screenshots/traveler-account-requested.png)

#### Traveler organizer setup

A traveler can activate organizer access from the website. The screen explains that submitted events stay private until administrator review.

![Traveler organizer setup](./docs/screenshots/traveler-organizer-setup.png)

### Organizer screens

#### Organizer Studio empty state

The Organizer Studio contains the event form, live preview, drafts and submissions, and guest coordination sections. When no data exists yet, each section explains what will appear there.

![Organizer Studio empty state](./docs/screenshots/organizer-studio-empty.png)

#### Organizer account view

The account header identifies the signed-in person as an organizer, while the reservation area remains available for any reservations they make as a participant.

![Organizer account](./docs/screenshots/organizer-account-empty.png)

### Administrator account state

#### Administrator account with a declined reservation

Administrators retain the same account and reservation view available to participants, with the role label identifying the account as an administrator.

![Administrator account with declined reservation](./docs/screenshots/admin-account-declined.png)

## Screenshot files

All supplied UI references are stored in [`docs/screenshots`](./docs/screenshots). The filenames retain their capture order so each image can be matched to the explanation above.
