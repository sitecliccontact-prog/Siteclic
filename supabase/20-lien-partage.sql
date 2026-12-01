-- SiteClic n°20 : un lien privé (aperçu ou éditeur) envoyé par erreur mène au vrai site s'il est en ligne.
-- À coller en entier dans Supabase > SQL Editor, puis « Run ». Peut être relancé sans risque.

create or replace function public.site_public_slug(p_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select s.slug from public.sites s
  where s.id = p_id and s.status = 'en_ligne' and s.slug is not null and s.published_content is not null
  limit 1;
$$;

revoke all on function public.site_public_slug(uuid) from public;
grant execute on function public.site_public_slug(uuid) to anon, authenticated;

-- « Partager l'aperçu » : un lien secret pour montrer un site PAS en ligne (sans compte, invisible pour Google).
alter table public.sites add column if not exists share_token text;
create unique index if not exists sites_share_token_key on public.sites (share_token);

create or replace function public.get_shared_preview(p_token text)
returns table (name text, content jsonb)
language sql
stable
security definer
set search_path = public
as $$
  select s.name, s.content from public.sites s
  where p_token ~ '^[A-Za-z0-9_-]{20,40}$' and s.share_token = p_token
  limit 1;
$$;

revoke all on function public.get_shared_preview(text) from public;
grant execute on function public.get_shared_preview(text) to anon, authenticated;
