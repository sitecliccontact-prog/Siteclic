-- SiteClic : « Faire payer la réservation » (22/12/2026).
-- La réservation n'existe pour le commerçant qu'une fois le paiement passé : en attendant, la place est tenue (statut « a_payer »).
-- Fonctions appelables seulement par le serveur de SiteClic (clé serveur). Rejouable sans risque.
-- Chaque instruction tient sur une ligne : facile à coller depuis un téléphone.

alter table public.reservations add column if not exists pay_session text, add column if not exists pay_mode text not null default '', add column if not exists pay_amount int not null default 0, add column if not exists pay_charged int not null default 0;

alter table public.reservations add column if not exists pay_account text not null default '', add column if not exists pay_refund_hours int not null default 24, add column if not exists pay_refunded int not null default 0;

alter table public.reservations drop constraint if exists reservations_status_check;
alter table public.reservations add constraint reservations_status_check check (status in ('nouvelle', 'confirmee', 'refusee', 'attente', 'a_payer'));

create or replace function public.reservation_hold(p_key text, p_slug text, p_name text, p_phone text, p_day date, p_time text, p_people int, p_message text, p_table text, p_mode text, p_amount int, p_account text, p_hours int) returns uuid language plpgsql security definer set search_path = public as $$ declare rid uuid; begin if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if; perform public.book_table(p_slug, p_name, p_phone, p_day, p_time, p_people, p_message, p_table); select r.id into rid from public.reservations r join public.sites s on s.id = r.site_id where s.slug = p_slug and r.phone = trim(p_phone) and r.day = p_day and r.time = p_time and r.created_at = now() limit 1; update public.reservations set status = 'a_payer', seen = true, pay_mode = p_mode, pay_amount = p_amount, pay_account = p_account, pay_refund_hours = p_hours where id = rid; return rid; end; $$;

create or replace function public.reservation_pay(p_key text, p_id uuid, p_action text, p_value text default '') returns jsonb language plpgsql security definer set search_path = public as $$ declare r jsonb; n int := 0; begin if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if; select to_jsonb(x) || jsonb_build_object('slug', s.slug, 'site', s.name, 'content', jsonb_build_object('brand', s.published_content->'brand', 'contact', s.published_content->'contact')) into r from public.reservations x join public.sites s on s.id = x.site_id where x.id = p_id for update of x; if r is null then return null; end if; if p_action = 'lier' then update public.reservations set pay_session = p_value where id = p_id and status = 'a_payer'; elsif p_action = 'paye' then update public.reservations set status = 'nouvelle', seen = false, email = coalesce(nullif(email, ''), left(p_value, 120)) where id = p_id and status = 'a_payer'; elsif p_action = 'liberer' then delete from public.reservations where id = p_id and status = 'a_payer'; elsif p_action = 'rembourse' then update public.reservations set pay_refunded = p_value::int where id = p_id; end if; get diagnostics n = row_count; return r || jsonb_build_object('changed', p_action <> 'voir' and n > 0); end; $$;

create or replace function public.reservation_pending(p_key text, p_slug text default null, p_phone text default null) returns setof uuid language plpgsql stable security definer set search_path = public as $$ begin if not public.server_key_ok(p_key) then raise exception 'cle_serveur'; end if; return query select r.id from public.reservations r join public.sites s on s.id = r.site_id where r.status = 'a_payer' and (p_slug is null or s.slug = p_slug) and (r.created_at < now() - interval '35 minutes' or r.phone = trim(p_phone)) order by r.created_at limit 20; end; $$;

revoke all on function public.reservation_hold(text, text, text, text, date, text, int, text, text, text, int, text, int) from public;
grant execute on function public.reservation_hold(text, text, text, text, date, text, int, text, text, text, int, text, int) to anon, authenticated;
revoke all on function public.reservation_pay(text, uuid, text, text) from public;
grant execute on function public.reservation_pay(text, uuid, text, text) to anon, authenticated;
revoke all on function public.reservation_pending(text, text, text) from public;
grant execute on function public.reservation_pending(text, text, text) to anon, authenticated;
