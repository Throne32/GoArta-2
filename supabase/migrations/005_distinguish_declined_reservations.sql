-- A guest cancellation and an organizer decline are different outcomes.
alter table public.reservations drop constraint if exists reservations_status_check;
alter table public.reservations add constraint reservations_status_check
  check (status in ('requested', 'confirmed', 'cancelled', 'declined'));
alter table public.reservations enable row level security;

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
     and new.status in ('confirmed', 'declined')
     and new.guest_count = old.guest_count then
    return new;
  end if;

  raise exception 'Only the event organizer or an administrator may review this seat request.' using errcode = '42501';
end;
$$;
