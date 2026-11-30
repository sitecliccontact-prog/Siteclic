-- SiteClic n°19 : avis laissés par les visiteurs sur le site, validés par le commerçant avant d'apparaître.
-- À coller en entier dans Supabase > SQL Editor, puis « Run ». Peut être relancé sans risque.

create table if not exists public.visitor_reviews (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.sites (id) on delete cascade,
  name text not null,
  text text not null,
  stars int not null check (stars between 1 and 5),
  created_at timestamptz not null default now()
);
create index if not exists visitor_reviews_site_idx on public.visitor_reviews (site_id, created_at desc);
alter table public.visitor_reviews enable row level security;

-- Le commerçant voit et supprime les avis reçus sur ses propres sites.
drop policy if exists "visitor_reviews_owner_select" on public.visitor_reviews;
create policy "visitor_reviews_owner_select" on public.visitor_reviews for select to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
drop policy if exists "visitor_reviews_owner_delete" on public.visitor_reviews;
create policy "visitor_reviews_owner_delete" on public.visitor_reviews for delete to authenticated
  using (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
revoke all on table public.visitor_reviews from anon;
grant select, delete on table public.visitor_reviews to authenticated;

-- Un visiteur laisse un avis (seulement si le site est en ligne et que le commerçant l'a permis).
create or replace function public.leave_review(p_slug text, p_name text, p_text text, p_stars int)
returns void language plpgsql security definer set search_path = public
as $$
declare sid uuid; n text := left(trim(coalesce(p_name, '')), 60); t text := left(trim(coalesce(p_text, '')), 400);
begin
  select s.id into sid from public.sites s
  where s.slug = p_slug and s.status = 'en_ligne' and coalesce((s.published_content ->> 'askReviews')::boolean, false) limit 1;
  if sid is null then raise exception 'avis_fermes'; end if;
  if length(n) < 1 or length(t) < 10 or p_stars is null or p_stars < 1 or p_stars > 5 then raise exception 'avis_invalide'; end if;
  if (select count(*) from public.visitor_reviews v where v.site_id = sid and v.created_at > now() - interval '1 day') >= 30 then
    raise exception 'avis_trop';
  end if;
  insert into public.visitor_reviews (site_id, name, text, stars) values (sid, n, t, p_stars);
end;
$$;
revoke all on function public.leave_review(text, text, text, int) from public;
grant execute on function public.leave_review(text, text, text, int) to anon, authenticated;
