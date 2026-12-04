-- SiteClic : nouvelles options du 04/12/2026
-- (rappels automatiques, gâteaux, groupes, gîtes, devis, abonnements, roue de la chance, anniversaires,
--  relance des clients absents, avis privé de satisfaction, accès employé).
-- À coller une seule fois dans Supabase > SQL Editor, puis « Run ». Rejouable sans risque.

-- 1) Réservations : e-mail du client (pour le rappel), date de départ (gîtes), photos (devis), rappel envoyé.
alter table public.reservations add column if not exists email text not null default '';
alter table public.reservations add column if not exists day_end date;
alter table public.reservations add column if not exists photos text[] not null default '{}';
alter table public.reservations add column if not exists reminded_at timestamptz;
alter table public.reservations add column if not exists reminded_sms boolean not null default false;

-- Le client laisse son e-mail juste après sa réservation (pour recevoir le rappel de la veille).
create or replace function public.reservation_email(p_slug text, p_phone text, p_day date, p_time text, p_email text)
returns boolean language plpgsql security definer set search_path = public
as $$
declare sid uuid; e text := lower(trim(coalesce(p_email, '')));
begin
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 120 then return false; end if;
  select s.id into sid from public.sites s where s.slug = p_slug and s.status = 'en_ligne' limit 1;
  if sid is null then return false; end if;
  update public.reservations r set email = e
  where r.id = (select r2.id from public.reservations r2
                where r2.site_id = sid and r2.phone = trim(p_phone) and r2.day = p_day and r2.time = p_time
                  and r2.email = '' and r2.created_at > now() - interval '10 minutes'
                order by r2.created_at desc limit 1);
  return found;
end;
$$;
revoke all on function public.reservation_email(text, text, date, text, text) from public;
grant execute on function public.reservation_email(text, text, date, text, text) to anon, authenticated;

-- 2) Demandes depuis le site : gâteau, groupe / privatisation, séjour (gîte), devis (artisan), abonnement.
--    Chaque type ne marche que si l'option est activée sur le site en ligne. 40 demandes par jour et par site au maximum.
create or replace function public.request_kind(
  p_slug text, p_kind text, p_name text, p_phone text, p_email text,
  p_day date, p_day_end date, p_time text, p_people int, p_service text, p_message text, p_photos text[]
) returns boolean
language plpgsql security definer set search_path = public
as $$
declare sid uuid; k text;
begin
  k := case p_kind when 'gateau' then 'cakes' when 'groupe' then 'groups' when 'sejour' then 'stay'
                   when 'devis' then 'quote' when 'abonnement' then 'plans' else null end;
  if k is null then raise exception 'demande_invalide'; end if;
  select s.id into sid from public.sites s
  where s.slug = p_slug and s.status = 'en_ligne' and coalesce((s.published_content -> k ->> 'enabled')::boolean, false) limit 1;
  if sid is null then raise exception 'demande_fermee'; end if;
  if length(trim(coalesce(p_name, ''))) not between 1 and 80 or length(trim(coalesce(p_phone, ''))) not between 6 and 30
     or coalesce(p_people, 1) not between 1 and 500 or length(coalesce(p_message, '')) > 1500 or length(coalesce(p_service, '')) > 200
     or length(coalesce(p_email, '')) > 120 or coalesce(array_length(p_photos, 1), 0) > 3
     or (p_day is not null and (p_day < current_date or p_day > current_date + 730))
     or (p_day_end is not null and (p_day is null or p_day_end <= p_day or p_day_end > p_day + 90))
     or coalesce(p_time, '') !~ '^([0-2][0-9]:[0-5][0-9])?$' then
    raise exception 'demande_invalide';
  end if;
  if exists (select 1 from unnest(coalesce(p_photos, '{}')) ph where ph !~ ('^' || p_slug || '/[a-z0-9-]+\.(jpg|png|webp)$')) then
    raise exception 'demande_invalide';
  end if;
  if (select count(*) from public.reservations r where r.site_id = sid and r.created_at > now() - interval '1 day') >= 80 then
    raise exception 'reservation_trop';
  end if;
  insert into public.reservations (site_id, name, phone, email, day, day_end, time, people, message, kind, service, photos)
  values (sid, trim(p_name), trim(p_phone), lower(trim(coalesce(p_email, ''))), coalesce(p_day, current_date), p_day_end,
          coalesce(nullif(p_time, ''), '00:00'), coalesce(p_people, 1), trim(coalesce(p_message, '')), p_kind,
          trim(coalesce(p_service, '')), coalesce(p_photos, '{}'));
  return true;
end;
$$;
revoke all on function public.request_kind(text, text, text, text, text, date, date, text, int, text, text, text[]) from public;
grant execute on function public.request_kind(text, text, text, text, text, date, date, text, int, text, text, text[]) to anon, authenticated;

-- Nuits déjà prises (séjours confirmés) : affichées comme indisponibles sur le site du gîte. Aucune donnée personnelle.
create or replace function public.stay_busy(p_slug text)
returns table (room text, day date, day_end date)
language sql stable security definer set search_path = public
as $$
  select r.service, r.day, r.day_end from public.reservations r join public.sites s on s.id = r.site_id
  where s.slug = p_slug and s.status = 'en_ligne' and r.kind = 'sejour' and r.status = 'confirmee'
    and r.day_end is not null and r.day_end >= current_date;
$$;
revoke all on function public.stay_busy(text) from public;
grant execute on function public.stay_busy(text) to anon, authenticated;

-- Photos jointes aux demandes de devis : dossier privé « devis/<adresse du site>/ », lisible par le commerçant seulement.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('devis', 'devis', false, 6291456, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "devis_insert_visitor" on storage.objects;
create policy "devis_insert_visitor" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'devis' and (storage.foldername(name))[1] in (
    select s.slug from public.sites s where s.status = 'en_ligne' and coalesce((s.published_content -> 'quote' ->> 'enabled')::boolean, false)));
drop policy if exists "devis_select_owner" on storage.objects;
create policy "devis_select_owner" on storage.objects for select to authenticated
  using (bucket_id = 'devis' and (storage.foldername(name))[1] in (select s.slug from public.sites s where s.user_id = auth.uid()));
drop policy if exists "devis_delete_owner" on storage.objects;
create policy "devis_delete_owner" on storage.objects for delete to authenticated
  using (bucket_id = 'devis' and (storage.foldername(name))[1] in (select s.slug from public.sites s where s.user_id = auth.uid()));

-- 3) Inscrits : date d'anniversaire (MM-JJ), d'où vient l'inscription, dernier cadeau d'anniversaire envoyé.
alter table public.subscribers add column if not exists birthday text not null default '';
alter table public.subscribers add column if not exists source text not null default 'newsletter';
alter table public.subscribers add column if not exists birthday_year int;

-- Inscription avec anniversaire (newsletter, roue de la chance ou cadeau d'anniversaire).
create or replace function public.subscribe_plus(p_slug text, p_contact text, p_birthday text, p_source text)
returns text language plpgsql security definer set search_path = public
as $$
declare sid uuid; c text := lower(trim(coalesce(p_contact, ''))); k text; b text := coalesce(p_birthday, '');
begin
  select s.id into sid from public.sites s
  where s.slug = p_slug and s.status = 'en_ligne'
    and (coalesce((s.published_content -> 'newsletter' ->> 'enabled')::boolean, false)
      or coalesce((s.published_content -> 'birthday' ->> 'enabled')::boolean, false)
      or coalesce((s.published_content -> 'wheel' ->> 'enabled')::boolean, false)) limit 1;
  if sid is null then raise exception 'newsletter_fermee'; end if;
  if b <> '' and b !~ '^(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$' then raise exception 'contact_invalide'; end if;
  if c ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(c) <= 120 then k := 'email';
  else
    c := regexp_replace(c, '[^0-9+]', '', 'g');
    if c ~ '^0[67][0-9]{8}$' then c := '+33' || substr(c, 2); end if;
    if c !~ '^\+?[0-9]{8,15}$' then raise exception 'contact_invalide'; end if;
    k := 'sms';
  end if;
  if (select count(*) from public.subscribers x where x.site_id = sid and x.created_at > now() - interval '1 day') >= 200 then
    raise exception 'newsletter_trop';
  end if;
  insert into public.subscribers (site_id, contact, kind, birthday, source)
  values (sid, c, k, b, case when p_source in ('newsletter', 'roue', 'anniversaire') then p_source else 'newsletter' end)
  on conflict (site_id, contact) do update set birthday = case when excluded.birthday <> '' then excluded.birthday else public.subscribers.birthday end;
  return k;
end;
$$;
revoke all on function public.subscribe_plus(text, text, text, text) from public;
grant execute on function public.subscribe_plus(text, text, text, text) to anon, authenticated;

-- 4) Roue de la chance : un seul tour par e-mail. Le lot est tiré ici (le visiteur ne peut pas tricher).
create or replace function public.wheel_spin(p_slug text, p_email text)
returns int language plpgsql security definer set search_path = public
as $$
declare sid uuid; n int; e text := lower(trim(coalesce(p_email, '')));
begin
  select s.id, jsonb_array_length(coalesce(s.published_content -> 'wheel' -> 'prizes', '[]')) into sid, n from public.sites s
  where s.slug = p_slug and s.status = 'en_ligne' and coalesce((s.published_content -> 'wheel' ->> 'enabled')::boolean, false) limit 1;
  if sid is null or coalesce(n, 0) = 0 then raise exception 'roue_fermee'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(e) > 120 then raise exception 'contact_invalide'; end if;
  if exists (select 1 from public.subscribers x where x.site_id = sid and x.contact = e and x.source = 'roue') then
    raise exception 'deja_joue';
  end if;
  if (select count(*) from public.subscribers x where x.site_id = sid and x.created_at > now() - interval '1 day') >= 300 then
    raise exception 'newsletter_trop';
  end if;
  insert into public.subscribers (site_id, contact, kind, source) values (sid, e, 'email', 'roue')
  on conflict (site_id, contact) do update set source = 'roue';
  return floor(random() * n)::int;
end;
$$;
revoke all on function public.wheel_spin(text, text) from public;
grant execute on function public.wheel_spin(text, text) to anon, authenticated;

-- 5) Avis privé de satisfaction (code à scanner sur la table) : seul le commerçant le lit.
create table if not exists public.site_feedback (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  stars int not null check (stars between 1 and 5),
  text text not null default '',
  contact text not null default '',
  seen boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists site_feedback_site_idx on public.site_feedback (site_id, created_at desc);
alter table public.site_feedback enable row level security;
drop policy if exists "feedback_owner_select" on public.site_feedback;
create policy "feedback_owner_select" on public.site_feedback for select to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
drop policy if exists "feedback_owner_update" on public.site_feedback;
create policy "feedback_owner_update" on public.site_feedback for update to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
drop policy if exists "feedback_owner_delete" on public.site_feedback;
create policy "feedback_owner_delete" on public.site_feedback for delete to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
revoke all on table public.site_feedback from anon;
grant select, update, delete on table public.site_feedback to authenticated;

create or replace function public.leave_feedback(p_slug text, p_stars int, p_text text, p_contact text)
returns boolean language plpgsql security definer set search_path = public
as $$
declare sid uuid;
begin
  select s.id into sid from public.sites s
  where s.slug = p_slug and s.status = 'en_ligne' and coalesce((s.published_content -> 'feedback' ->> 'enabled')::boolean, false) limit 1;
  if sid is null then raise exception 'avis_ferme'; end if;
  if p_stars not between 1 and 5 or length(coalesce(p_text, '')) > 1000 or length(coalesce(p_contact, '')) > 120 then
    raise exception 'avis_invalide';
  end if;
  if (select count(*) from public.site_feedback f where f.site_id = sid and f.created_at > now() - interval '1 day') >= 150 then
    raise exception 'avis_trop';
  end if;
  insert into public.site_feedback (site_id, stars, text, contact) values (sid, p_stars, trim(coalesce(p_text, '')), trim(coalesce(p_contact, '')));
  return true;
end;
$$;
revoke all on function public.leave_feedback(text, int, text, text) from public;
grant execute on function public.leave_feedback(text, int, text, text) to anon, authenticated;

-- 6) Envois automatiques du jour (appelé par le serveur SiteClic, une fois par jour, avec sa clé) :
--    rappels de la veille, cadeaux d'anniversaire, relance des clients absents. Chaque envoi est noté : jamais deux fois.
create table if not exists public.winback_sent (
  site_id uuid not null references public.sites (id) on delete cascade,
  email text not null,
  sent_at timestamptz not null default now(),
  primary key (site_id, email)
);
alter table public.winback_sent enable row level security;
revoke all on table public.winback_sent from anon, authenticated;

create or replace function public.daily_due(p_key text)
returns table (kind text, channel text, contact text, name text, brand text, slug text, day date, "time" text, people int, service text, offer text)
language plpgsql security definer set search_path = public
as $$
declare
  t date := (now() at time zone 'Europe/Paris')::date;
  r record;
  sms_used int;
begin
  if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if;

  -- a) Rappels de la veille (réservations, rendez-vous, événements de demain).
  for r in
    select x.id, x.site_id, x.email, x.phone, x.name, x.day, x.time, x.people, x.kind, x.service,
           s.name as brand, s.slug, coalesce((s.published_content -> 'reminders' ->> 'sms')::boolean, false) as sms
    from public.reservations x join public.sites s on s.id = x.site_id
    where x.day = t + 1 and x.reminded_at is null and x.status in ('nouvelle', 'confirmee')
      and x.kind in ('table', 'rdv', 'evenement', 'session')
      and s.status = 'en_ligne' and coalesce((s.published_content -> 'reminders' ->> 'enabled')::boolean, false)
  loop
    if r.email <> '' then
      update public.reservations set reminded_at = now() where id = r.id;
      return query select 'rappel'::text, 'email'::text, r.email, r.name, r.brand, r.slug, r.day, r.time, r.people, r.service, ''::text;
    elsif r.sms then
      select count(*) into sms_used from public.reservations y
      where y.site_id = r.site_id and y.reminded_sms and y.reminded_at >= date_trunc('month', now());
      if sms_used < 100 then
        update public.reservations set reminded_at = now(), reminded_sms = true where id = r.id;
        return query select 'rappel'::text, 'sms'::text, r.phone, r.name, r.brand, r.slug, r.day, r.time, r.people, r.service, ''::text;
      end if;
    end if;
  end loop;

  -- b) Cadeaux d'anniversaire (une fois par an et par client).
  for r in
    select x.id, x.contact, s.name as brand, s.slug, coalesce(s.published_content -> 'birthday' ->> 'offer', '') as offer
    from public.subscribers x join public.sites s on s.id = x.site_id
    where x.kind = 'email' and x.birthday = to_char(t, 'MM-DD') and coalesce(x.birthday_year, 0) < extract(year from t)::int
      and s.status = 'en_ligne' and coalesce((s.published_content -> 'birthday' ->> 'enabled')::boolean, false)
  loop
    update public.subscribers set birthday_year = extract(year from t)::int where id = r.id;
    return query select 'anniversaire'::text, 'email'::text, r.contact, ''::text, r.brand, r.slug, t, ''::text, 0, ''::text, r.offer;
  end loop;

  -- c) Relance des clients absents : dernière visite il y a exactement N mois (une relance tous les 6 mois au plus).
  for r in
    with last as (
      select x.site_id, x.email, max(x.day) as last_day, (array_agg(x.name order by x.day desc))[1] as name
      from public.reservations x where x.email <> '' and x.status <> 'refusee' group by x.site_id, x.email
    )
    select l.site_id, l.email, l.name, s.name as brand, s.slug, coalesce(s.published_content -> 'winback' ->> 'offer', '') as offer
    from last l join public.sites s on s.id = l.site_id
    where s.status = 'en_ligne' and coalesce((s.published_content -> 'winback' ->> 'enabled')::boolean, false)
      and l.last_day = t - (greatest(coalesce((s.published_content -> 'winback' ->> 'months')::int, 2), 1) * 30)
      and not exists (select 1 from public.winback_sent w where w.site_id = l.site_id and w.email = l.email and w.sent_at > now() - interval '180 days')
  loop
    insert into public.winback_sent (site_id, email) values (r.site_id, r.email)
    on conflict (site_id, email) do update set sent_at = now();
    return query select 'relance'::text, 'email'::text, r.email, r.name, r.brand, r.slug, t, ''::text, 0, ''::text, r.offer;
  end loop;
end;
$$;
revoke all on function public.daily_due(text) from public;
grant execute on function public.daily_due(text) to anon, authenticated;

-- 7) Accès employé : le commerçant donne l'e-mail d'un employé, qui peut changer le menu du jour,
--    l'annonce et l'happy hour (et rien d'autre).
create table if not exists public.site_staff (
  site_id uuid not null references public.sites (id) on delete cascade,
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  created_at timestamptz not null default now(),
  primary key (site_id, email)
);
alter table public.site_staff enable row level security;
drop policy if exists "staff_owner_all" on public.site_staff;
create policy "staff_owner_all" on public.site_staff for all to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
revoke all on table public.site_staff from anon;
grant select, insert, delete on table public.site_staff to authenticated;

create or replace function public.staff_sites()
returns table (id uuid, name text, slug text, special jsonb, notice jsonb, happy jsonb)
language sql stable security definer set search_path = public
as $$
  select s.id, s.name, s.slug, s.content -> 'special', s.content -> 'notice', s.content -> 'happy'
  from public.sites s join public.site_staff st on st.site_id = s.id
  where st.email = lower(coalesce(auth.jwt() ->> 'email', '')) and s.user_id <> auth.uid();
$$;
revoke all on function public.staff_sites() from public;
grant execute on function public.staff_sites() to authenticated;

create or replace function public.staff_update(p_site uuid, p_key text, p_value jsonb)
returns boolean language plpgsql security definer set search_path = public
as $$
begin
  if p_key not in ('special', 'notice', 'happy') then raise exception 'interdit'; end if;
  if not exists (select 1 from public.site_staff st where st.site_id = p_site and st.email = lower(coalesce(auth.jwt() ->> 'email', ''))) then
    raise exception 'interdit';
  end if;
  if length(coalesce(p_value::text, '')) > 3000 then raise exception 'trop_long'; end if;
  update public.sites set
    content = jsonb_set(coalesce(content, '{}'), array[p_key], coalesce(p_value, 'null'::jsonb)),
    published_content = case when published_content is null then null
                             else jsonb_set(published_content, array[p_key], coalesce(p_value, 'null'::jsonb)) end
  where id = p_site;
  return true;
end;
$$;
revoke all on function public.staff_update(uuid, text, jsonb) from public;
grant execute on function public.staff_update(uuid, text, jsonb) to authenticated;

-- 8) Petits usages de l'IA inclus (ardoise en photo, réponses aux avis, brouillon de devis) :
--    pas décomptés des modifications, mais 20 par jour et par compte au maximum (protège le crédit IA).
create table if not exists public.small_ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  created_at timestamptz not null default now()
);
create index if not exists small_ai_usage_idx on public.small_ai_usage (user_id, created_at);
alter table public.small_ai_usage enable row level security;
revoke all on table public.small_ai_usage from anon, authenticated;

create or replace function public.small_ai_hit(p_kind text)
returns boolean language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then return false; end if;
  if (select count(*) from public.small_ai_usage u where u.user_id = auth.uid() and u.created_at > now() - interval '1 day') >= 20 then
    return false;
  end if;
  insert into public.small_ai_usage (user_id, kind) values (auth.uid(), left(coalesce(p_kind, ''), 20));
  return true;
end;
$$;
revoke all on function public.small_ai_hit(text) from public;
grant execute on function public.small_ai_hit(text) to authenticated;
