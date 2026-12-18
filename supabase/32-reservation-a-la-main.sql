-- Jury-500 n°175 : le commerçant ajoute à la main une réservation prise au téléphone (bouton « + Ajouter une réservation »).
-- À coller une seule fois dans Supabase > SQL Editor, puis « Run ». Sans ce texte, l'ajout passe quand même (plus lentement, 40 par jour au plus).
drop policy if exists "reservations_owner_insert" on public.reservations;
create policy "reservations_owner_insert" on public.reservations for insert to authenticated
  with check (exists (select 1 from public.sites s where s.id = site_id and s.user_id = auth.uid()));
