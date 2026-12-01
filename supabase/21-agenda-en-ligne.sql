-- SiteClic : option « Agenda en ligne » (karting, escape game, cours, location…) (01/12/2026).
-- Les visiteurs réservent des places sur un créneau ; la base revérifie tout (pas de surbooking).
-- À exécuter une fois dans Supabase > SQL Editor, puis « Run ». Rejouable sans risque.

-- Réserver des places sur un créneau.
create or replace function public.book_session(
  p_slug text, p_day date, p_time text, p_activity int, p_name text, p_phone text, p_people int, p_message text
) returns int
language plpgsql security definer set search_path = public
as $$
declare
  sid uuid; s jsonb; act jsonb; seats int; taken int; mins int; t int; t_open int; t_close int; step int;
  today date := (now() at time zone 'Europe/Paris')::date;
  now_min int := extract(hour from (now() at time zone 'Europe/Paris'))::int * 60 + extract(minute from (now() at time zone 'Europe/Paris'))::int;
begin
  select x.id, x.published_content -> 'sessions' into sid, s from public.sites x
  where x.slug = p_slug and x.status = 'en_ligne' and (x.published_content -> 'sessions' ->> 'enabled')::boolean
  limit 1;
  if sid is null then raise exception 'agenda_indisponible'; end if;
  act := s -> 'activities' -> p_activity;
  if act is null then raise exception 'agenda_indisponible'; end if;
  if length(trim(p_name)) not between 1 and 80 or length(trim(p_phone)) not between 6 and 30
     or p_people not between 1 and 50 or length(coalesce(p_message, '')) > 300
     or p_time !~ '^[0-2][0-9]:[0-5][0-9]$' then
    raise exception 'agenda_invalide';
  end if;
  -- Jour ouvert, dans la période proposée, pas fermé exceptionnellement.
  if p_day < today or p_day >= today + 7 * least(greatest(coalesce((s ->> 'weeks')::int, 3), 1), 8)
     or not (s -> 'days') @> to_jsonb(extract(dow from p_day)::int)
     or coalesce(s -> 'closed', '[]') @> to_jsonb(to_char(p_day, 'YYYY-MM-DD')) then
    raise exception 'jour_ferme';
  end if;
  -- L'heure doit être un vrai départ de l'agenda, pas passée, pas bloquée.
  mins := greatest((act ->> 'minutes')::int, 5);
  t := split_part(p_time, ':', 1)::int * 60 + split_part(p_time, ':', 2)::int;
  t_open := split_part(s ->> 'open', ':', 1)::int * 60 + split_part(s ->> 'open', ':', 2)::int;
  t_close := split_part(s ->> 'close', ':', 1)::int * 60 + split_part(s ->> 'close', ':', 2)::int;
  step := greatest(coalesce((s ->> 'every')::int, 30), 10);
  if t < t_open or t + mins > t_close or (t - t_open) % step <> 0
     or (p_day = today and t <= now_min)
     or coalesce(s -> 'blocked', '[]') @> to_jsonb(to_char(p_day, 'YYYY-MM-DD') || ' ' || p_time) then
    raise exception 'creneau_ferme';
  end if;
  perform pg_advisory_xact_lock(hashtext('session:' || sid::text || p_day::text || p_time || p_activity::text));
  if (select count(*) from public.reservations r where r.site_id = sid and r.created_at > now() - interval '1 day') >= 150 then
    raise exception 'reservation_trop';
  end if;
  seats := greatest(coalesce((act ->> 'seats')::int, 1), 1);
  select coalesce(sum(people), 0) into taken from public.reservations
  where site_id = sid and kind = 'session' and day = p_day and time = p_time and service = left(act ->> 'name', 60)
    and status in ('nouvelle', 'confirmee');
  if taken + p_people > seats then raise exception 'complet:%', greatest(seats - taken, 0); end if;
  insert into public.reservations (site_id, name, phone, day, time, people, message, kind, service, duration)
  values (sid, trim(p_name), trim(p_phone), p_day, p_time, p_people, coalesce(trim(p_message), ''), 'session', left(act ->> 'name', 60), mins);
  return seats - taken - p_people;
end;
$$;
revoke all on function public.book_session(text, date, text, int, text, text, int, text) from public;
grant execute on function public.book_session(text, date, text, int, text, text, int, text) to anon, authenticated;

-- Places déjà prises un jour donné, par activité et par heure (sans nom ni téléphone).
create or replace function public.session_taken(p_slug text, p_day date)
returns table (service text, at_time text, taken int)
language sql stable security definer set search_path = public
as $$
  select r.service, r.time, sum(r.people)::int
  from public.reservations r join public.sites s on s.id = r.site_id
  where s.slug = p_slug and s.status = 'en_ligne' and r.kind = 'session' and r.day = p_day and r.status in ('nouvelle', 'confirmee')
  group by r.service, r.time;
$$;
revoke all on function public.session_taken(text, date) from public;
grant execute on function public.session_taken(text, date) to anon, authenticated;
