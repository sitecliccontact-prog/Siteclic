-- SiteClic n°22 : « Héberger mon site moi-même » (le site est envoyé sur le compte Netlify du commerçant).
-- À coller en entier dans Supabase > SQL Editor, puis « Run ». Peut être relancé sans risque.

create table if not exists public.site_hosting (
  site_id uuid primary key references public.sites(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  provider text not null default 'netlify',
  token text not null,                         -- code de connexion Netlify donné par le commerçant (jamais affiché)
  account text,                                -- e-mail du compte Netlify du commerçant
  remote_id text,                              -- identifiant du site chez Netlify
  url text,                                    -- adresse du site chez Netlify (ex. https://mon-commerce.netlify.app)
  file_hashes jsonb not null default '{}'::jsonb,
  last_deploy_at timestamptz,
  last_error text,
  created_at timestamptz not null default now()
);

alter table public.site_hosting enable row level security;

drop policy if exists "hebergement du proprietaire" on public.site_hosting;
create policy "hebergement du proprietaire" on public.site_hosting
  for all
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid())
  );
