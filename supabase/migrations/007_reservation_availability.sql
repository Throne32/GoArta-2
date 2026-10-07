-- A pending request holds its requested seats until it is confirmed, declined,
-- or cancelled. Locking the event row makes concurrent requests and confirmations
-- use the same capacity check, including when clients write directly to Supabase.
create or replace function public.enforce_reservation_availability()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  event_publication text;
  event_status text;
  event_start timestamptz;
  event_capacity integer;
  occupied_seats bigint;
begin
  -- Closing or declining a request must remain possible after the event starts.
  if new.status not in ('requested', 'confirmed') then
    return new;
  end if;

  select e.publication_status, e.status, e.starts_at, e.capacity
    into event_publication, event_status, event_start, event_capacity
    from public.events e
    where e.id = new.event_id
    for update;

  if not found or event_publication <> 'published' or event_status <> 'Upcoming'
     or event_start is null or event_start <= now() then
    raise exception 'Seat requests are closed for this gathering.' using errcode = '23514';
  end if;

  if event_capacity is not null then
    select coalesce(sum(r.guest_count), 0)
      into occupied_seats
      from public.reservations r
      where r.event_id = new.event_id
        and r.status in ('requested', 'confirmed')
        and r.id <> new.id;

    if occupied_seats + new.guest_count > event_capacity then
      raise exception 'Not enough seats remain for this request.' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists validate_reservation_availability on public.reservations;
create trigger validate_reservation_availability
before insert or update of event_id, guest_count, status on public.reservations
for each row execute function public.enforce_reservation_availability();

revoke all on function public.enforce_reservation_availability() from public, anon, authenticated;

-- Do not allow a later capacity edit to invalidate seats already held.
create or replace function public.enforce_event_capacity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  occupied_seats bigint;
begin
  if new.capacity is null or new.capacity is not distinct from old.capacity then
    return new;
  end if;

  select coalesce(sum(r.guest_count), 0)
    into occupied_seats
    from public.reservations r
    where r.event_id = new.id
      and r.status in ('requested', 'confirmed');

  if occupied_seats > new.capacity then
    raise exception 'Capacity cannot be lower than seats already requested or confirmed.' using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists enforce_event_capacity on public.events;
create trigger enforce_event_capacity
before update of capacity on public.events
for each row execute function public.enforce_event_capacity();

revoke all on function public.enforce_event_capacity() from public, anon, authenticated;
