-- SiteClic : anti-abus (17/12/2026, rapport du jury n°5).
-- Ferme les portes : les compteurs de l'assistant, des réservations et de la voix ne peuvent plus être
-- appelés directement depuis Internet, seulement par le serveur de SiteClic (clé secrète SUPABASE_SECRET_KEY dans Vercel),
-- qui vérifie d'abord les limites par visiteur.
-- IMPORTANT : à lancer APRÈS avoir mis SUPABASE_SECRET_KEY dans Vercel et redéployé (sinon les réservations s'arrêtent).
-- Rejouable sans risque.

-- 1) Compteur anti-abus générique (une ligne par passage, effacée après 2 jours).
create table if not exists public.rate_hits (
  id bigserial primary key,
  key text not null,
  at timestamptz not null default now()
);
create index if not exists rate_hits_key_idx on public.rate_hits (key, at);
alter table public.rate_hits enable row level security;
revoke all on table public.rate_hits from anon, authenticated;

create or replace function public.rate_hit(p_key text, p_max int, p_seconds int)
returns boolean
language plpgsql security definer set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('rate:' || p_key));
  if (select count(*) from public.rate_hits where key = p_key and at > now() - make_interval(secs => p_seconds)) >= p_max then
    return false;
  end if;
  insert into public.rate_hits (key) values (left(p_key, 120));
  if random() < 0.01 then delete from public.rate_hits where at < now() - interval '2 days'; end if;
  return true;
end;
$$;
revoke all on function public.rate_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_hit(text, int, int) to service_role;

-- 2) Les compteurs et l'enregistrement des réservations : serveur SiteClic seulement.
do $$
declare f text;
begin
  foreach f in array array[
    'public.assistant_conv(text, text, text, text)',
    'public.assistant_hit(text, text)',
    'public.book_table(text, text, text, date, text, int, text, text)',
    'public.request_reservation(text, text, text, date, text, int, text)',
    'public.reservation_email(text, text, date, text, text)',
    'public.attach_reservation_payment(text, text, date, text, text, text, int)'
  ] loop
    if to_regprocedure(f) is not null then
      execute format('revoke all on function %s from public, anon, authenticated', f);
      execute format('grant execute on function %s to service_role', f);
    end if;
  end loop;
end $$;

select 'Anti-abus installé' as resultat;
