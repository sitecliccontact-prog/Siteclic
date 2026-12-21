-- SiteClic 29 : « Signaler un problème », journal des erreurs + alertes, effacement des vieilles données (17/12/2026).
-- À exécuter une fois dans Supabase > SQL Editor, puis « Run ». Peut être relancé sans risque.
-- Personne ne peut lire ces tables directement : tout passe par des fonctions protégées.

-- 1) Journal des erreurs (pannes de l'IA, du serveur ou de l'écran du commerçant).
create table if not exists public.incidents (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  source text not null default 'serveur',
  fingerprint text not null,
  message text not null default '',
  path text not null default '',
  slug text not null default '',
  detail text not null default ''
);
create index if not exists incidents_fp_idx on public.incidents (fingerprint, created_at desc);
create index if not exists incidents_time_idx on public.incidents (created_at desc);
alter table public.incidents enable row level security;
revoke all on table public.incidents from anon, authenticated;

-- Note une erreur (appelé seulement par le serveur SiteClic, avec sa clé) et rend le nombre de fois
-- où la même erreur est arrivée dans la dernière heure (pour décider s'il faut prévenir le propriétaire).
create or replace function public.incident_log(p_key text, p_source text, p_fingerprint text, p_message text, p_path text, p_slug text, p_detail text)
returns int language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if;
  -- Garde-fou : au plus 2 000 erreurs notées par heure (le reste est ignoré).
  if (select count(*) from public.incidents where created_at > now() - interval '1 hour') >= 2000 then return 0; end if;
  insert into public.incidents (source, fingerprint, message, path, slug, detail)
  values (left(coalesce(p_source, 'serveur'), 20), left(coalesce(p_fingerprint, '?'), 120), left(coalesce(p_message, ''), 500),
          left(coalesce(p_path, ''), 200), left(coalesce(p_slug, ''), 80), left(coalesce(p_detail, ''), 2000));
  select count(*) into n from public.incidents where fingerprint = left(coalesce(p_fingerprint, '?'), 120) and created_at > now() - interval '1 hour';
  return n;
end;
$$;
revoke all on function public.incident_log(text, text, text, text, text, text, text) from public;
grant execute on function public.incident_log(text, text, text, text, text, text, text) to anon, authenticated;

-- 2) Signalements des commerçants (bouton « Signaler un problème »).
create table if not exists public.problem_reports (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  user_id uuid references auth.users on delete set null,
  email text not null default '',
  site_name text not null default '',
  message text not null,
  page text not null default '',
  device text not null default '',
  last_error text not null default '',
  status text not null default 'nouveau'
);
create index if not exists problem_reports_user_idx on public.problem_reports (user_id, created_at desc);
alter table public.problem_reports enable row level security;
revoke all on table public.problem_reports from anon, authenticated;

-- Enregistre un signalement du commerçant connecté et rend son numéro (au plus 10 par jour et par compte).
create or replace function public.problem_report(p_message text, p_site text, p_page text, p_device text, p_last_error text)
returns bigint language plpgsql security definer set search_path = public
as $$
declare rid bigint; uid uuid := auth.uid();
begin
  if uid is null then raise exception 'non_connecte'; end if;
  if length(trim(coalesce(p_message, ''))) < 3 then raise exception 'message_vide'; end if;
  if (select count(*) from public.problem_reports where user_id = uid and created_at > now() - interval '1 day') >= 10 then
    raise exception 'trop_de_signalements';
  end if;
  insert into public.problem_reports (user_id, email, site_name, message, page, device, last_error)
  values (uid, coalesce((select email from auth.users where id = uid), ''), left(coalesce(p_site, ''), 120),
          left(trim(p_message), 3000), left(coalesce(p_page, ''), 300), left(coalesce(p_device, ''), 300), left(coalesce(p_last_error, ''), 1000))
  returning id into rid;
  return rid;
end;
$$;
revoke all on function public.problem_report(text, text, text, text, text) from public;
grant execute on function public.problem_report(text, text, text, text, text) to authenticated;

-- 3) Pour le propriétaire (page « Mes statistiques ») : derniers signalements et erreurs les plus fréquentes.
create or replace function public.team_reports()
returns table (id bigint, created_at timestamptz, email text, site_name text, message text, page text, device text, last_error text, status text)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_team_session() then raise exception 'reserve_proprietaire'; end if;
  return query select r.id, r.created_at, r.email, r.site_name, r.message, r.page, r.device, r.last_error, r.status
    from public.problem_reports r order by r.created_at desc limit 50;
end;
$$;
revoke all on function public.team_reports() from public;
grant execute on function public.team_reports() to authenticated;

create or replace function public.team_report_done(p_id bigint)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_team_session() then raise exception 'reserve_proprietaire'; end if;
  update public.problem_reports set status = 'regle' where id = p_id;
end;
$$;
revoke all on function public.team_report_done(bigint) from public;
grant execute on function public.team_report_done(bigint) to authenticated;

create or replace function public.team_incidents()
returns table (fingerprint text, message text, source text, path text, times bigint, last_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.is_team_session() then raise exception 'reserve_proprietaire'; end if;
  return query select i.fingerprint, max(i.message), max(i.source), max(i.path), count(*), max(i.created_at)
    from public.incidents i where i.created_at > now() - interval '7 days'
    group by i.fingerprint order by max(i.created_at) desc limit 30;
end;
$$;
revoke all on function public.team_incidents() from public;
grant execute on function public.team_incidents() to authenticated;

-- 4) Effacement automatique des vieilles données (appelé chaque jour par le serveur, avec sa clé) :
--    réservations et rendez-vous passés depuis plus d'1 an, erreurs de plus de 90 jours,
--    signalements de plus de 2 ans.
create or replace function public.purge_old_data(p_key text)
returns table (reservations_effacees int, erreurs_effacees int, signalements_effaces int)
language plpgsql security definer set search_path = public
as $$
declare a int; b int; c int;
begin
  if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if;
  delete from public.reservations where day < current_date - interval '1 year';
  get diagnostics a = row_count;
  delete from public.incidents where created_at < now() - interval '90 days';
  get diagnostics b = row_count;
  delete from public.problem_reports where created_at < now() - interval '2 years';
  get diagnostics c = row_count;
  return query select a, b, c;
end;
$$;
revoke all on function public.purge_old_data(text) from public;
grant execute on function public.purge_old_data(text) to anon, authenticated;
