-- Jury-500 n°290 : vrai lien « Me désinscrire » en 1 clic dans les e-mails « Vous nous manquez », « Joyeux anniversaire » et rappels.
-- À coller une seule fois dans Supabase > SQL Editor, puis « Run ». Sans ce texte, le lien affiche « bientôt disponible » et rien ne casse.

create table if not exists public.email_optouts (
  email text not null,
  slug text not null,
  created_at timestamptz not null default now(),
  primary key (email, slug)
);
alter table public.email_optouts enable row level security;
-- Aucune règle : personne ne lit cette liste directement, seulement le serveur de SiteClic (clé serveur).

-- Le visiteur se désinscrit des e-mails d'un commerce : noté + retiré de la liste des inscrits de ce site.
create or replace function public.email_optout_add(p_key text, p_email text, p_slug text)
returns void language plpgsql security definer set search_path = public
as $$
declare e text := lower(trim(coalesce(p_email, '')));
begin
  if not public.server_key_ok(p_key) then raise exception 'interdit'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(coalesce(p_slug, '')) = 0 then raise exception 'invalide'; end if;
  insert into public.email_optouts (email, slug) values (e, p_slug) on conflict do nothing;
  delete from public.subscribers x using public.sites s
    where s.id = x.site_id and s.slug = p_slug and lower(x.contact) = e;
end;
$$;
revoke all on function public.email_optout_add(text, text, text) from public;
grant execute on function public.email_optout_add(text, text, text) to anon, authenticated;

-- Les adresses désinscrites (pour ne plus leur écrire).
create or replace function public.email_optout_list(p_key text)
returns table (email text, slug text) language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.server_key_ok(p_key) then raise exception 'interdit'; end if;
  return query select o.email, o.slug from public.email_optouts o;
end;
$$;
revoke all on function public.email_optout_list(text) from public;
grant execute on function public.email_optout_list(text) to anon, authenticated;
