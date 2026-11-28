-- SiteClic n°18 : e-mails automatiques, « Supprimer mon compte », historique des versions.
-- À coller en entier dans Supabase > SQL Editor, puis « Run ». Peut être relancé sans risque.

-- 1) Préférences du compte (e-mails activés ou non, e-mail de bienvenue déjà envoyé).
create table if not exists public.user_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email_notify boolean not null default true,
  welcomed_at timestamptz
);
alter table public.user_prefs enable row level security;
revoke all on table public.user_prefs from anon, authenticated;

create or replace function public.my_prefs()
returns jsonb language sql stable security definer set search_path = public
as $$
  select jsonb_build_object('email_notify', coalesce((select email_notify from public.user_prefs where user_id = auth.uid()), true));
$$;
revoke all on function public.my_prefs() from public;
grant execute on function public.my_prefs() to authenticated;

create or replace function public.set_email_notify(p_on boolean)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'connexion'; end if;
  insert into public.user_prefs (user_id, email_notify) values (auth.uid(), p_on)
  on conflict (user_id) do update set email_notify = excluded.email_notify;
end;
$$;
revoke all on function public.set_email_notify(boolean) from public;
grant execute on function public.set_email_notify(boolean) to authenticated;

-- Vrai une seule fois par compte : le serveur envoie alors l'e-mail de bienvenue.
create or replace function public.welcome_once()
returns boolean language plpgsql security definer set search_path = public
as $$
declare done timestamptz;
begin
  if auth.uid() is null then return false; end if;
  insert into public.user_prefs (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  select welcomed_at into done from public.user_prefs where user_id = auth.uid();
  if done is not null then return false; end if;
  update public.user_prefs set welcomed_at = now() where user_id = auth.uid();
  return true;
end;
$$;
revoke all on function public.welcome_once() from public;
grant execute on function public.welcome_once() to authenticated;

-- Adresse e-mail du commerçant d'un site (lue uniquement par le serveur SiteClic, avec sa clé).
create or replace function public.owner_contact(p_key text, p_slug text)
returns table (email text, site text)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if;
  return query
    select u.email::text, s.name from public.sites s
    join auth.users u on u.id = s.user_id
    left join public.user_prefs p on p.user_id = s.user_id
    where s.slug = p_slug and coalesce(p.email_notify, true) and u.email is not null
    limit 1;
end;
$$;
revoke all on function public.owner_contact(text, text) from public;
grant execute on function public.owner_contact(text, text) to anon, authenticated;

-- Rapport du lundi par e-mail (un seul par semaine et par compte).
create table if not exists public.weekly_email_sent (
  user_id uuid primary key references auth.users (id) on delete cascade,
  sent_at timestamptz not null default now()
);
alter table public.weekly_email_sent enable row level security;
revoke all on table public.weekly_email_sent from anon, authenticated;

create or replace function public.weekly_due_email(p_key text)
returns table (email text, visits int, res int, orders int, sales int)
language plpgsql security definer set search_path = public
as $$
declare u record; t date := (now() at time zone 'Europe/Paris')::date; w jsonb;
begin
  if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if;
  for u in select distinct s.user_id, au.email::text as email from public.sites s
           join auth.users au on au.id = s.user_id
           left join public.user_prefs p on p.user_id = s.user_id
           where s.status = 'en_ligne' and coalesce(p.email_notify, true) and au.email is not null
             and not exists (select 1 from public.weekly_email_sent ws where ws.user_id = s.user_id and ws.sent_at > now() - interval '6 days') loop
    select jsonb_build_object(
      'visits', coalesce(sum((public.site_week(s.id, t - 7, t)->>'visits')::int), 0),
      'res', coalesce(sum((public.site_week(s.id, t - 7, t)->>'reservations')::int + (public.site_week(s.id, t - 7, t)->>'rdv')::int), 0),
      'orders', coalesce(sum((public.site_week(s.id, t - 7, t)->>'orders')::int), 0),
      'sales', coalesce(sum((public.site_week(s.id, t - 7, t)->>'sales')::int), 0))
    into w from public.sites s where s.user_id = u.user_id and s.status = 'en_ligne';
    insert into public.weekly_email_sent (user_id, sent_at) values (u.user_id, now())
    on conflict (user_id) do update set sent_at = now();
    if (w->>'visits')::int = 0 and (w->>'res')::int = 0 and (w->>'orders')::int = 0 then continue; end if;
    return query select u.email, (w->>'visits')::int, (w->>'res')::int, (w->>'orders')::int, (w->>'sales')::int;
  end loop;
end;
$$;
revoke all on function public.weekly_due_email(text) from public;
grant execute on function public.weekly_due_email(text) to anon, authenticated;

-- 2) Supprimer mon compte (RGPD) : efface le compte et tout ce qui lui appartient (sites, réservations, commandes…).
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth
as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'connexion'; end if;
  delete from public.relief_usage where user_id = me;
  delete from public.sites where user_id = me;
  delete from auth.users where id = me;
end;
$$;
revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;

-- 3) Historique des versions : SiteClic garde une copie du site avant chaque modification
--    (au plus une toutes les 10 minutes, les 30 dernières), pour « revenir au site d'hier ».
create table if not exists public.site_versions (
  id bigserial primary key,
  site_id uuid not null references public.sites (id) on delete cascade,
  content jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists site_versions_site_idx on public.site_versions (site_id, created_at desc);
alter table public.site_versions enable row level security;
revoke all on table public.site_versions from anon, authenticated;
grant select on table public.site_versions to authenticated;
drop policy if exists "versions_select_own" on public.site_versions;
create policy "versions_select_own" on public.site_versions for select
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));

create or replace function public.keep_site_version()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  if old.content is distinct from new.content and not exists (
    select 1 from public.site_versions v where v.site_id = old.id and v.created_at > now() - interval '10 minutes'
  ) then
    insert into public.site_versions (site_id, content) values (old.id, old.content);
    delete from public.site_versions where site_id = old.id and id not in (
      select id from public.site_versions where site_id = old.id order by created_at desc limit 30
    );
  end if;
  return new;
end;
$$;
drop trigger if exists sites_keep_version on public.sites;
create trigger sites_keep_version before update of content on public.sites
  for each row execute function public.keep_site_version();
