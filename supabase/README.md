# GoArta backend setup

1. Create a Supabase project.
2. Open the Supabase SQL editor and run `migrations/001_goarta_core.sql` once, then run each later numbered migration in order.
3. Copy `.env.example` to `.env.local` and add the project URL, publishable key, server-only secret key, and Google AI key. Never expose the Supabase secret or Google key as `NEXT_PUBLIC_*` values. Legacy anon/service-role keys remain supported as fallbacks.
4. In Supabase Authentication, enable email/password. Add the local and deployed `/login` URLs to the allowed redirect URLs.
5. Google sign-in is hidden by default. To enable it, configure the Google provider and callback URL in Supabase Authentication, then set `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`. Do not enable the button before the provider is configured.
6. New accounts start as `traveler`. Bootstrap the first administrator once from the SQL editor:

```sql
update public.users
set role = 'admin'
where email = 'YOUR_ACCOUNT_EMAIL';
```

7. Sign in with that account and open `/admin`. The Review Desk publishes or rejects event submissions. Grant organizer access by updating the member's `role` in Supabase; administrator roles are managed only there.

The public Events page only reads `published` and `Upcoming` events. Drafts, pending events, conversations, itineraries, reservations, profiles, and uploaded files are protected by row-level security.

Payment and standalone past-event pages are intentionally not part of this setup.
