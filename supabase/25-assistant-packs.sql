-- SiteClic : assistant IA de réservation en PACKS de conversations (07/12/2026).
-- Remplace les forfaits au mois (Essentiel / Pro). Tarif dégressif : 100 = 10 €, 300 = 18 €, 1000 = 49 €.
-- 10 conversations offertes à chaque site en ligne pour essayer. Les conversations achetées ne périment pas.
-- Plus de conversations → le site repasse sur le formulaire de réservation (inchangé).
-- Rejouable sans risque.

-- 1) Packs achetés pour chaque site (écrits seulement par SiteClic / Stripe, lisibles par le propriétaire).
create table if not exists public.site_ai_packs (
  id bigserial primary key,
  site_id uuid not null references public.sites (id) on delete cascade,
  conversations int not null check (conversations > 0),
  cents int not null default 0,
  stripe_session text unique,
  created_at timestamptz not null default now()
);
create index if not exists site_ai_packs_site_idx on public.site_ai_packs (site_id);
alter table public.site_ai_packs enable row level security;
drop policy if exists "site_ai_packs_owner_read" on public.site_ai_packs;
create policy "site_ai_packs_owner_read" on public.site_ai_packs for select
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));

-- 2) Total de conversations disponibles pour un site (10 offertes + packs). Comptes SiteClic : illimité.
create or replace function public.ai_quota(p_site uuid)
returns int
language sql stable security definer set search_path = public
as $$
  select case
    when exists (select 1 from public.sites s join auth.users u on u.id = s.user_id
                 where s.id = p_site and u.email ~* '^siteclic\.contact(\+[^@]*)?@gmail\.com$') then 100000000
    else 10 + coalesce((select sum(conversations)::int from public.site_ai_packs where site_id = p_site), 0)
  end;
$$;
revoke all on function public.ai_quota(uuid) from public;

-- 3) Le site a-t-il encore des conversations ?
create or replace function public.assistant_status(p_slug text)
returns boolean
language plpgsql stable security definer set search_path = public
as $$
declare sid uuid; q int;
begin
  select id into sid from public.sites where slug = p_slug and status = 'en_ligne';
  if sid is null then return false; end if;
  q := public.ai_quota(sid);
  return q > 0 and (select count(*) from public.assistant_convs where site_id = sid) < q;
end;
$$;
revoke all on function public.assistant_status(text) from public;
grant execute on function public.assistant_status(text) to anon, authenticated;

-- 4) Compte une conversation (ou un message dans une conversation déjà ouverte).
--    Réponses : 'ok', 'off' (site hors ligne), 'quota' (plus de conversations), 'trop' (abus).
create or replace function public.assistant_conv(p_slug text, p_conv text, p_visitor text, p_kind text)
returns text
language plpgsql security definer set search_path = public
as $$
declare sid uuid; q int; m date := public.paris_month(); r public.assistant_convs;
begin
  if p_conv is null or length(p_conv) < 8 or length(p_conv) > 64 then return 'trop'; end if;
  select id into sid from public.sites where slug = p_slug and status = 'en_ligne';
  if sid is null then return 'off'; end if;
  q := public.ai_quota(sid);
  if q = 0 then return 'off'; end if;
  perform pg_advisory_xact_lock(hashtext('conv:' || sid::text));
  select * into r from public.assistant_convs where site_id = sid and conv = p_conv;
  if found then
    if p_kind = 'voix' then
      if r.voix >= 40 then return 'trop'; end if;
      update public.assistant_convs set voix = voix + 1 where site_id = sid and conv = p_conv;
    else
      if r.messages >= 24 then return 'trop'; end if;
      update public.assistant_convs set messages = messages + 1 where site_id = sid and conv = p_conv;
    end if;
    return 'ok';
  end if;
  if (select count(*) from public.assistant_convs where site_id = sid) >= q then return 'quota'; end if;
  if (select count(*) from public.assistant_convs where site_id = sid and visitor = left(p_visitor, 80)
      and created_at > now() - interval '1 day') >= 8 then return 'trop'; end if;
  insert into public.assistant_convs (site_id, conv, visitor, month, messages, voix)
  values (sid, p_conv, left(p_visitor, 80), m, case when p_kind = 'voix' then 0 else 1 end, case when p_kind = 'voix' then 1 else 0 end);
  return 'ok';
end;
$$;
revoke all on function public.assistant_conv(text, text, text, text) from public;
grant execute on function public.assistant_conv(text, text, text, text) to anon, authenticated;

-- 5) Pour l'éditeur : conversations disponibles (quota) et utilisées (used), depuis le début.
create or replace function public.assistant_offer(p_site uuid)
returns table (plan text, quota int, used int, active_until timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not exists (select 1 from public.sites where id = p_site and user_id = auth.uid()) then return; end if;
  return query
    select null::text,
           public.ai_quota(p_site),
           (select count(*)::int from public.assistant_convs c where c.site_id = p_site),
           null::timestamptz;
end;
$$;
revoke all on function public.assistant_offer(uuid) from public;
grant execute on function public.assistant_offer(uuid) to authenticated;
