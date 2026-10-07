create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  fname text not null default '',
  lname text not null default '',
  short_bio text not null default '',
  profile_pic text,
  phnumber text,
  countrycode text default '+91',
  role text not null default 'traveler' check (role in ('traveler','organizer','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id,email,fname,lname)
  values (new.id,coalesce(new.email,''),coalesce(new.raw_user_meta_data->>'first_name',''),coalesce(new.raw_user_meta_data->>'last_name',''))
  on conflict (id) do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

create or replace function public.protect_profile_role() returns trigger language plpgsql as $$
begin
  if new.role is distinct from old.role and current_setting('request.jwt.claim.role',true) <> 'service_role' then
    new.role := old.role;
  end if;
  new.updated_at := now();
  return new;
end; $$;
drop trigger if exists protect_profile_role on public.users;
create trigger protect_profile_role before update on public.users for each row execute procedure public.protect_profile_role();

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references public.users(id) on delete cascade,
  title text not null check (char_length(title) between 4 and 140),
  slug text not null unique,
  description text not null check (char_length(description) between 20 and 1200),
  date_range text not null,
  starts_at timestamptz,
  venue_name text not null,
  image_url text,
  status text not null default 'Upcoming' check (status in ('Upcoming','Past','Cancelled')),
  publication_status text not null default 'draft' check (publication_status in ('draft','pending','published','rejected')),
  categories text[] not null default '{}',
  entry_type text default 'Reservation',
  ticket_options jsonb not null default '[]'::jsonb,
  capacity integer check (capacity is null or capacity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index if not exists events_publication_idx on public.events(publication_status,status,starts_at);
create index if not exists events_organizer_idx on public.events(organizer_id);

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  guest_count integer not null default 1 check (guest_count between 1 and 8),
  status text not null default 'requested' check (status in ('requested','confirmed','cancelled')),
  created_at timestamptz not null default now(),
  unique(event_id,user_id)
);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  subscribed_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null default 'New Conversation',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_type text not null check (sender_type in ('user','ai')),
  content text not null check (char_length(content) between 1 and 12000),
  created_at timestamptz not null default now()
);
create table if not exists public.itineraries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  destination text not null default 'Goa',
  duration_days integer check (duration_days between 1 and 30),
  travel_style text,
  budget_range text,
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;
alter table public.events enable row level security;
alter table public.reservations enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.itineraries enable row level security;

create policy "profiles read own" on public.users for select using (auth.uid()=id);
create policy "profiles update own" on public.users for update using (auth.uid()=id) with check (auth.uid()=id);
create policy "published events public" on public.events for select using (publication_status='published' or organizer_id=auth.uid() or exists(select 1 from public.users u where u.id=auth.uid() and u.role='admin'));
create policy "organizers create events" on public.events for insert with check (organizer_id=auth.uid() and exists(select 1 from public.users u where u.id=auth.uid() and u.role in ('organizer','admin')));
create policy "organizers update own events" on public.events for update using (organizer_id=auth.uid() or exists(select 1 from public.users u where u.id=auth.uid() and u.role='admin')) with check (organizer_id=auth.uid() or exists(select 1 from public.users u where u.id=auth.uid() and u.role='admin'));
create policy "organizers delete own drafts" on public.events for delete using ((organizer_id=auth.uid() and publication_status='draft') or exists(select 1 from public.users u where u.id=auth.uid() and u.role='admin'));
create policy "reservations own" on public.reservations for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "organizers read reservations for own events" on public.reservations for select using (
  exists(select 1 from public.events e where e.id=event_id and e.organizer_id=auth.uid())
  or exists(select 1 from public.users u where u.id=auth.uid() and u.role='admin')
);
create policy "organizers update reservations for own events" on public.reservations for update using (
  exists(select 1 from public.events e where e.id=event_id and e.organizer_id=auth.uid())
  or exists(select 1 from public.users u where u.id=auth.uid() and u.role='admin')
) with check (
  exists(select 1 from public.events e where e.id=event_id and e.organizer_id=auth.uid())
  or exists(select 1 from public.users u where u.id=auth.uid() and u.role='admin')
);
create policy "conversations own" on public.conversations for all using (user_id=auth.uid()) with check (user_id=auth.uid());
create policy "messages through own conversation" on public.messages for all using (exists(select 1 from public.conversations c where c.id=conversation_id and c.user_id=auth.uid())) with check (exists(select 1 from public.conversations c where c.id=conversation_id and c.user_id=auth.uid()));
create policy "itineraries own" on public.itineraries for all using (user_id=auth.uid()) with check (user_id=auth.uid());

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('event-images','event-images',true,5242880,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy "event images public read" on storage.objects for select using (bucket_id='event-images');
create policy "organizers upload event images" on storage.objects for insert to authenticated with check (bucket_id='event-images' and (storage.foldername(name))[1]=auth.uid()::text and exists(select 1 from public.users u where u.id=auth.uid() and u.role in ('organizer','admin')));
create policy "organizers update event images" on storage.objects for update to authenticated using (bucket_id='event-images' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "organizers delete event images" on storage.objects for delete to authenticated using (bucket_id='event-images' and (storage.foldername(name))[1]=auth.uid()::text);
