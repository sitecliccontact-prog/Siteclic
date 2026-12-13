-- SiteClic 28 : « Personnaliser » sur le lien d'aperçu partagé (/voir/...).
-- Le commerçant qui reçoit le lien peut changer le style, les couleurs, le relief et le décor de fêtes,
-- sans compte et sans IA. Seulement sur un site jamais mis en ligne. Peut être relancé sans risque.
create or replace function public.save_shared_look(p_token text, p_theme text, p_look jsonb, p_festive text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare n int;
begin
  if p_token !~ '^[A-Za-z0-9_-]{20,40}$' then return false; end if;
  if p_theme not in ('bistrot','atelier','terracotta','minuit','jardin','riviera','galerie','retro') then return false; end if;
  if p_festive not in ('off','auto','noel','nouvel-an','saint-valentin','paques','fete-des-meres','14-juillet','halloween') then return false; end if;
  if p_look is not null and (jsonb_typeof(p_look) <> 'object' or length(p_look::text) > 600) then return false; end if;
  update public.sites
     set content = case when p_look is null then content - 'look' else jsonb_set(content, '{look}', p_look) end
                   || jsonb_build_object('theme', p_theme, 'festive', p_festive)
   where share_token = p_token and published_content is null;
  get diagnostics n = row_count;
  return n > 0;
end;
$$;

revoke all on function public.save_shared_look(text, text, jsonb, text) from public;
grant execute on function public.save_shared_look(text, text, jsonb, text) to anon, authenticated;
