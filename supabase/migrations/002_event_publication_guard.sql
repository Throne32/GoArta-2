-- Prevent authenticated clients from publishing or unpublishing events directly.
-- Admins can still moderate through the Review Desk; service-role and SQL editor
-- operations remain available for trusted administration.
create or replace function public.protect_event_publication_status()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  is_admin boolean := false;
begin
  if auth.role() is distinct from 'authenticated' then
    return new;
  end if;

  select coalesce(u.role = 'admin', false)
  into is_admin
  from public.users u
  where u.id = auth.uid();

  if is_admin then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.publication_status = 'published' then
      raise exception 'Only administrators can publish events.' using errcode = '42501';
    end if;
    new.published_at := null;
  else
    if new.publication_status is distinct from old.publication_status
       and (new.publication_status = 'published' or old.publication_status = 'published') then
      raise exception 'Only administrators can change a published event status.' using errcode = '42501';
    end if;
    new.published_at := old.published_at;
  end if;

  return new;
end;
$$;

create trigger protect_event_publication_status
before insert or update of publication_status, published_at on public.events
for each row execute function public.protect_event_publication_status();
