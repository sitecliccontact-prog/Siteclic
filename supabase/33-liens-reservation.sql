-- SiteClic : liens dans les e-mails de réservation (jury-500, 18/12/2026).
-- n°123 : le client annule lui-même sa réservation ou son rendez-vous (lien « Annuler » dans l'e-mail).
-- n°308 : le commerçant confirme ou refuse en 1 toucher depuis l'e-mail « Nouvelle réservation ».
-- n°208 : effacer un passage du compteur anti-doublon quand une réservation n'a pas pu s'enregistrer.
-- Appelable seulement par le serveur de SiteClic (clé serveur). Rejouable sans risque.

-- En 2 fonctions courtes (plus facile à coller depuis un téléphone).
create or replace function public.reservation_act_change(p_id uuid, p_action text, p_status text, p_day date, p_msg text) returns text language plpgsql security definer set search_path = public as $$ begin if p_action = 'annulee' then if p_status in ('nouvelle', 'confirmee', 'attente') and p_day >= (now() at time zone 'Europe/Paris')::date then update public.reservations set status = 'refusee', seen = false, message = left('❌ Annulée par le client' || case when coalesce(p_msg, '') <> '' then ' · ' || p_msg else '' end, 500) where id = p_id; return 'annulee'; end if; elsif p_action in ('confirmee', 'refusee') and p_status = 'nouvelle' then update public.reservations set status = p_action, seen = true where id = p_id; return p_action; end if; return p_status; end; $$; revoke all on function public.reservation_act_change(uuid, text, text, date, text) from public, anon, authenticated;
create or replace function public.reservation_act(p_key text, p_id uuid, p_action text) returns jsonb language plpgsql security definer set search_path = public as $$ declare r record; done text; begin if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if; if p_action not in ('voir', 'confirmee', 'refusee', 'annulee') then raise exception 'action_invalide'; end if; select x.id, x.name, coalesce(x.email, '') as email, x.phone, x.day, x.time, x.people, x.kind, x.service, x.table_label, s.slug, s.name as site, jsonb_build_object('brand', s.published_content->'brand', 'contact', s.published_content->'contact') as content, x.status as prev, x.message into r from public.reservations x join public.sites s on s.id = x.site_id where x.id = p_id; if not found then return null; end if; done := public.reservation_act_change(p_id, p_action, r.prev, r.day, r.message); return (to_jsonb(r) - 'message') || jsonb_build_object('status', done, 'already', done = r.prev and p_action <> 'voir'); end; $$;
revoke all on function public.reservation_act(text, uuid, text) from public; grant execute on function public.reservation_act(text, uuid, text) to anon, authenticated;

create or replace function public.rate_forget(p_key text)
returns void language plpgsql security definer set search_path = public
as $$
begin
  delete from public.rate_hits where key = left(p_key, 120) and at > now() - interval '1 day';
exception when undefined_table then null;
end;
$$;
revoke all on function public.rate_forget(text) from public, anon, authenticated;
grant execute on function public.rate_forget(text) to service_role;

-- La demande qui vient d'arriver (pour mettre « Confirmer » / « Refuser » dans l'e-mail du commerçant).
create or replace function public.reservation_find(p_key text, p_slug text, p_phone text, p_day date, p_time text)
returns uuid language plpgsql stable security definer set search_path = public
as $$
declare rid uuid;
begin
  if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if;
  select r.id into rid from public.reservations r join public.sites s on s.id = r.site_id
    where s.slug = p_slug and r.phone = trim(p_phone) and r.day = p_day and r.time = p_time
      and r.created_at > now() - interval '10 minutes'
    order by r.created_at desc limit 1;
  return rid;
end;
$$;
revoke all on function public.reservation_find(text, text, text, date, text) from public;
grant execute on function public.reservation_find(text, text, text, date, text) to anon, authenticated;

-- n°280 : le compteur de visites n'est plus appelable directement depuis Internet,
-- seulement par le serveur de SiteClic (qui compte une seule visite par visiteur et par jour).
create or replace function public.visit_hit_server(p_key text, p_slug text)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if;
  perform public.visit_hit(p_slug);
end;
$$;
revoke all on function public.visit_hit_server(text, text) from public;
grant execute on function public.visit_hit_server(text, text) to anon, authenticated;
revoke execute on function public.visit_hit(text) from anon, authenticated;
