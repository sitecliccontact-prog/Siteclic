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
