-- Reveal only the guest label needed to identify reservations for an organizer's
-- own events. Keep the rest of each guest profile protected by its existing RLS.
create or replace function public.organizer_reservation_guest_names()
returns table (reservation_id uuid, guest_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id,
    coalesce(
      nullif(btrim(concat_ws(' ', nullif(btrim(u.fname), ''), nullif(btrim(u.lname), ''))), ''),
      u.email
    )
  from public.reservations r
  join public.users u on u.id = r.user_id
  join public.events e on e.id = r.event_id
  where e.organizer_id = (select auth.uid())
     or exists (
       select 1 from public.users actor
       where actor.id = (select auth.uid()) and actor.role = 'admin'
     );
$$;

revoke all on function public.organizer_reservation_guest_names() from public;
grant execute on function public.organizer_reservation_guest_names() to authenticated;
