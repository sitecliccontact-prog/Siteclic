-- SiteClic : « Vidéos de métier » (31/12/2026). Une seule vidéo par métier (burger, pizza…), faite par l'IA vidéo de SiteClic
-- depuis la page « Mes statistiques », pour tous les sites de ce métier. Réservé au propriétaire. Rejouable sans risque.
-- cost_cents = centimes de dollar déjà engagés chez fal.ai : sert au plafond de dépense.

create table if not exists public.trade_videos (id uuid primary key default gen_random_uuid(), trade text not null, step text not null default 'image' check (step in ('image', 'choix', 'depart', 'lancement', 'video', 'pret', 'erreur')), job text not null default '', cost_cents int not null default 0 check (cost_cents >= 0), first_url text not null default '', last_url text not null default '', src text not null default '', updated_at timestamptz not null default now(), created_at timestamptz not null default now());

alter table public.trade_videos enable row level security;

drop policy if exists "trade_videos_team" on public.trade_videos;
create policy "trade_videos_team" on public.trade_videos for all to authenticated using ((select public.is_team_session())) with check ((select public.is_team_session()));

revoke all on public.trade_videos from anon;
grant select, insert, update on public.trade_videos to authenticated;
revoke delete on public.trade_videos from authenticated;
