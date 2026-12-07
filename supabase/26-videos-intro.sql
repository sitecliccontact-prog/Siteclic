-- Vidéos d'intro du Mode cinéma faites par l'IA (07/12/2026). À coller une seule fois dans Supabase > SQL Editor, puis « Run ».

-- 1. Le compteur d'utilisation de l'IA compte aussi les vidéos (3 incluses par site payé).
alter table public.ai_usage drop constraint if exists ai_usage_kind_check;
alter table public.ai_usage add constraint ai_usage_kind_check check (kind in ('creation', 'import', 'modification', 'video'));

-- 2. Le dossier « photos » accepte aussi les vidéos MP4 (30 Mo max).
update storage.buckets
set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'video/mp4'], file_size_limit = 31457280
where id = 'photos';
