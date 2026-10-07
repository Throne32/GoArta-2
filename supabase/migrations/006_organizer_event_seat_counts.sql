-- Aggregate seat quantities in the database so dashboard totals remain correct
-- even when an organizer has more reservations than the API's row limit.
create or replace function public.organizer_event_seat_counts()
returns table (event_id uuid, confirmed_seats bigint, pending_seats bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    e.id,
    coalesce(sum(r.guest_count) filter (where r.status = 'confirmed'), 0)::bigint,
    coalesce(sum(r.guest_count) filter (where r.status = 'requested'), 0)::bigint
  from public.events e
  left join public.reservations r on r.event_id = e.id
  where e.organizer_id = (select auth.uid())
  group by e.id;
$$;

revoke all on function public.organizer_event_seat_counts() from public;
revoke all on function public.organizer_event_seat_counts() from anon;
grant execute on function public.organizer_event_seat_counts() to authenticated;
