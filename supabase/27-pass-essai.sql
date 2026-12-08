-- Pass essai à 1 € (08/12) : compte les utilisations de l'IA faites depuis l'achat du premier pass.
-- (Les sites faits pendant l'ancien essai gratuit ne sont pas déduits du pass.)
create or replace function public.ai_use_since(p_kind text, p_since timestamptz)
returns int
language sql stable security definer set search_path = public
as $$
  select count(*)::int
  from public.ai_usage u
  where u.user_id = auth.uid()
    and u.created_at >= p_since
    and (u.kind = p_kind or (p_kind in ('creation', 'import') and u.kind in ('creation', 'import')));
$$;

revoke all on function public.ai_use_since(text, timestamptz) from public;
grant execute on function public.ai_use_since(text, timestamptz) to authenticated;
