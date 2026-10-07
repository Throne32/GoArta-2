-- Keep published event and reservation history intact while enabling
-- organizers to clean up unpublished submissions and guests to cancel seats.

drop policy if exists "organizers delete own drafts" on public.events;
create policy "organizers delete own unpublished events" on public.events
for delete using (
  (organizer_id = auth.uid() and publication_status in ('draft', 'rejected'))
  or exists (select 1 from public.users u where u.id = auth.uid() and u.role = 'admin')
);

drop policy if exists "reservations own" on public.reservations;
create policy "reservation owners read own" on public.reservations
for select using (user_id = auth.uid());
create policy "reservation owners request seats" on public.reservations
for insert with check (user_id = auth.uid() and status = 'requested');
create policy "reservation owners update own status" on public.reservations
for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.protect_reservation_changes()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  is_admin boolean := false;
  owns_event boolean := false;
begin
  if auth.role() is distinct from 'authenticated' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.user_id = auth.uid() and new.status = 'requested' then
      return new;
    end if;
    raise exception 'Reservations must be created by their guest as a seat request.' using errcode = '42501';
  end if;

  select coalesce(u.role = 'admin', false) into is_admin
  from public.users u where u.id = auth.uid();
  if is_admin then return new; end if;

  if new.user_id is distinct from old.user_id or new.event_id is distinct from old.event_id then
    raise exception 'Reservation owner and event cannot be changed.' using errcode = '42501';
  end if;

  if old.user_id = auth.uid() then
    if old.status in ('requested', 'confirmed')
       and new.status = 'cancelled'
       and new.guest_count = old.guest_count then
      return new;
    end if;
    if old.status = 'cancelled' and new.status = 'requested' then
      return new;
    end if;
    raise exception 'Guests may only cancel or re-request their own reservation.' using errcode = '42501';
  end if;

  select exists (
    select 1 from public.events e
    where e.id = old.event_id and e.organizer_id = auth.uid()
  ) into owns_event;
  if owns_event and old.status = 'requested'
     and new.status in ('confirmed', 'cancelled')
     and new.guest_count = old.guest_count then
    return new;
  end if;

  raise exception 'Only the event organizer or an administrator may review this seat request.' using errcode = '42501';
end;
$$;

create trigger protect_reservation_changes
before insert or update on public.reservations
for each row execute function public.protect_reservation_changes();
