-- SiteClic · texte SQL 24 : options du 04/12/2026 (soir)
-- Commandes des entreprises, planning des employés, boîte à idées, rapports concurrents,
-- demandes de services (e-mail pro, pub Instagram, réponses aux messages).
-- À coller en entier dans Supabase → SQL Editor → Run. Peut être relancé sans risque.

-- 1) Demandes depuis le site : on ajoute « entreprise » (commandes des entreprises).
create or replace function public.request_kind(
  p_slug text, p_kind text, p_name text, p_phone text, p_email text,
  p_day date, p_day_end date, p_time text, p_people int, p_service text, p_message text, p_photos text[]
) returns boolean
language plpgsql security definer set search_path = public
as $$
declare sid uuid; k text;
begin
  k := case p_kind when 'gateau' then 'cakes' when 'groupe' then 'groups' when 'sejour' then 'stay'
                   when 'devis' then 'quote' when 'abonnement' then 'plans' when 'entreprise' then 'business' else null end;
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

-- 2) Planning des employés : une grille par semaine (lundi), visible par le patron et ses employés.
create table if not exists public.site_schedule (
  site_id uuid not null references public.sites (id) on delete cascade,
  week date not null,
  rows jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (site_id, week),
  check (length(rows::text) < 20000)
);
alter table public.site_schedule enable row level security;
drop policy if exists "schedule_owner_all" on public.site_schedule;
create policy "schedule_owner_all" on public.site_schedule for all to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
revoke all on table public.site_schedule from anon;
grant select, insert, update, delete on table public.site_schedule to authenticated;

create or replace function public.staff_schedule()
returns table (site_id uuid, name text, week date, rows jsonb)
language sql stable security definer set search_path = public
as $$
  select s.id, s.name, sc.week, sc.rows
  from public.sites s
  join public.site_staff st on st.site_id = s.id
  join public.site_schedule sc on sc.site_id = s.id
  where st.email = lower(coalesce(auth.jwt() ->> 'email', '')) and sc.week >= current_date - 7
  order by sc.week;
$$;
revoke all on function public.staff_schedule() from public;
grant execute on function public.staff_schedule() to authenticated;

-- 3) Boîte à idées et sondage : réponses des visiteurs, lisibles par le commerçant seulement.
create table if not exists public.site_ideas (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  choice text not null default '' check (length(choice) <= 60),
  text text not null default '' check (length(text) <= 600),
  created_at timestamptz not null default now()
);
create index if not exists site_ideas_site on public.site_ideas (site_id, created_at desc);
alter table public.site_ideas enable row level security;
drop policy if exists "ideas_owner_select" on public.site_ideas;
create policy "ideas_owner_select" on public.site_ideas for select to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
drop policy if exists "ideas_owner_delete" on public.site_ideas;
create policy "ideas_owner_delete" on public.site_ideas for delete to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
revoke all on table public.site_ideas from anon;
grant select, delete on table public.site_ideas to authenticated;

create or replace function public.submit_idea(p_slug text, p_choice text, p_text text)
returns boolean language plpgsql security definer set search_path = public
as $$
declare sid uuid; ch jsonb;
begin
  select s.id, s.published_content -> 'ideas' -> 'choices' into sid, ch from public.sites s
  where s.slug = p_slug and s.status = 'en_ligne' and coalesce((s.published_content -> 'ideas' ->> 'enabled')::boolean, false) limit 1;
  if sid is null then raise exception 'idees_fermees'; end if;
  if coalesce(p_choice, '') <> '' and not (coalesce(ch, '[]'::jsonb) ? p_choice) then raise exception 'idee_invalide'; end if;
  if coalesce(p_choice, '') = '' and length(trim(coalesce(p_text, ''))) < 2 then raise exception 'idee_invalide'; end if;
  if length(coalesce(p_text, '')) > 600 then raise exception 'idee_invalide'; end if;
  if (select count(*) from public.site_ideas i where i.site_id = sid and i.created_at > now() - interval '1 day') >= 300 then
    raise exception 'idees_trop';
  end if;
  insert into public.site_ideas (site_id, choice, text) values (sid, coalesce(p_choice, ''), trim(coalesce(p_text, '')));
  return true;
end;
$$;
revoke all on function public.submit_idea(text, text, text) from public;
grant execute on function public.submit_idea(text, text, text) to anon, authenticated;

-- 4) Rapports (surveiller les concurrents) : gardés pour le commerçant.
create table if not exists public.site_reports (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  kind text not null default 'concurrents' check (kind in ('concurrents')),
  body text not null check (length(body) <= 12000),
  created_at timestamptz not null default now()
);
create index if not exists site_reports_site on public.site_reports (site_id, created_at desc);
alter table public.site_reports enable row level security;
drop policy if exists "reports_owner_all" on public.site_reports;
create policy "reports_owner_all" on public.site_reports for all to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()))
  with check (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
revoke all on table public.site_reports from anon;
grant select, insert, delete on table public.site_reports to authenticated;

-- 5) Services mis en place par l'équipe SiteClic : adresse e-mail pro, pub Instagram, réponses aux messages.
--    Le commerçant fait la demande ; l'équipe passe « status » à 'actif' une fois branché.
create table if not exists public.service_requests (
  site_id uuid not null references public.sites (id) on delete cascade,
  kind text not null check (kind in ('email_pro', 'pub', 'messages')),
  data jsonb not null default '{}'::jsonb check (length(data::text) < 4000),
  status text not null default 'demande' check (status in ('demande', 'actif', 'refuse', 'arrete')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (site_id, kind)
);
alter table public.service_requests enable row level security;
drop policy if exists "services_owner_select" on public.service_requests;
create policy "services_owner_select" on public.service_requests for select to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
revoke all on table public.service_requests from anon;
grant select on table public.service_requests to authenticated;

-- Demande (ou mise à jour) par le commerçant : repasse en « demande », sauf pour arrêter.
create or replace function public.service_request(p_site uuid, p_kind text, p_data jsonb, p_stop boolean default false)
returns text language plpgsql security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.sites s where s.id = p_site and s.user_id = auth.uid()) then raise exception 'interdit'; end if;
  if p_kind not in ('email_pro', 'pub', 'messages') then raise exception 'service_invalide'; end if;
  if length(coalesce(p_data, '{}'::jsonb)::text) >= 4000 then raise exception 'trop_long'; end if;
  insert into public.service_requests (site_id, kind, data, status)
  values (p_site, p_kind, coalesce(p_data, '{}'::jsonb), case when p_stop then 'arrete' else 'demande' end)
  on conflict (site_id, kind) do update set data = excluded.data, status = excluded.status, updated_at = now();
  return case when p_stop then 'arrete' else 'demande' end;
end;
$$;
revoke all on function public.service_request(uuid, text, jsonb, boolean) from public;
grant execute on function public.service_request(uuid, text, jsonb, boolean) to authenticated;
