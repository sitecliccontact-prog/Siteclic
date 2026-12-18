-- SiteClic : liens dans les e-mails de réservation (jury-500, 18/12/2026).
-- n°123 : le client annule lui-même sa réservation ou son rendez-vous (lien « Annuler » dans l'e-mail).
-- n°308 : le commerçant confirme ou refuse en 1 toucher depuis l'e-mail « Nouvelle réservation ».
-- n°208 : effacer un passage du compteur anti-doublon quand une réservation n'a pas pu s'enregistrer.
-- Appelable seulement par le serveur de SiteClic (clé serveur). Rejouable sans risque.

create or replace function public.reservation_act(p_key text, p_id uuid, p_action text)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare r record; done text;
begin
  if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if;
  if p_action not in ('voir', 'confirmee', 'refusee', 'annulee') then raise exception 'action_invalide'; end if;
  select res.id, res.status, res.name, res.email, res.phone, res.day, res.time, res.people, res.kind, res.service, res.table_label, res.message,
         s.slug, s.name as site_name, s.published_content as content
    into r
    from public.reservations res join public.sites s on s.id = res.site_id
    where res.id = p_id;
  if not found then return null; end if;
  done := r.status;
  if p_action = 'annulee' then
    if r.status in ('nouvelle', 'confirmee', 'attente') and r.day >= (now() at time zone 'Europe/Paris')::date then
      update public.reservations set status = 'refusee', seen = false,
        message = left('❌ Annulée par le client' || case when coalesce(r.message, '') <> '' then ' · ' || r.message else '' end, 500)
        where id = p_id;
      done := 'annulee';
    end if;
  elsif p_action in ('confirmee', 'refusee') then
    if r.status = 'nouvelle' then
      update public.reservations set status = p_action, seen = true where id = p_id;
      done := p_action;
    end if;
  end if;
  return jsonb_build_object(
    'id', r.id, 'status', done, 'prev', r.status, 'already', done = r.status and p_action <> 'voir',
    'name', r.name, 'email', coalesce(r.email, ''), 'phone', r.phone, 'day', r.day, 'time', r.time, 'people', r.people,
    'kind', r.kind, 'service', r.service, 'table_label', r.table_label, 'slug', r.slug, 'site', r.site_name,
    'content', jsonb_build_object('brand', r.content->'brand', 'contact', r.content->'contact'));
end;
$$;
revoke all on function public.reservation_act(text, uuid, text) from public;
grant execute on function public.reservation_act(text, uuid, text) to anon, authenticated;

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
