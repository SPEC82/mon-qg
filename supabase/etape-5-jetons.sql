-- Étape 5 : jetons personnels, pour Siri et le widget « Ma journée ».
-- À exécuter UNE fois : Supabase → SQL Editor → coller tout le fichier → Run.
--
-- Siri et Scriptable ne peuvent pas utiliser ta connexion Google. Ils présentent un jeton :
--   siri   : ajouter une tâche ou un événement, rien d'autre
--   widget : lire la journée, rien d'autre
-- La base ne garde que l'empreinte (SHA-256) du jeton : elle permet de le reconnaître, pas de
-- le retrouver.

begin;

create table public.personal_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  label text not null check (label in ('siri', 'widget')),
  created_at timestamptz not null default now(),
  revoked_at timestamptz                              -- rempli : le jeton ne marche plus
);

alter table public.personal_tokens enable row level security;

create policy "Mes jetons seulement" on public.personal_tokens
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Dans l'appli : créer un jeton, voir sa date, le désactiver. Même l'empreinte n'est pas lisible.
revoke all on public.personal_tokens from anon, authenticated;
grant select (id, label, created_at, revoked_at), insert (token_hash, label), update (revoked_at)
  on public.personal_tokens to authenticated;

-- Les fonctions « capture » et « widget » reconnaissent les jetons, et « capture » ajoute des tâches
grant select on public.personal_tokens to service_role;
grant insert on public.tasks to service_role;

commit;
