-- Étape 3 : table des réglages (heure du bilan, mode léger…).
-- À exécuter UNE fois : Supabase → SQL Editor → coller tout le fichier → Run.
-- Une seule ligne par compte, toujours nommée « main ».

begin;

create table public.settings (
  id text not null default 'main' check (id = 'main'),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  review_time time not null default '20:00',
  light_mode boolean not null default false,
  reminder_minutes integer not null default 15,
  timezone text not null default 'Europe/Paris',
  last_review_day date,                     -- jour du dernier bilan fait
  review_gcal_event_id text,                -- étape 4 : événement Google du rappel du bilan
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- La modification la plus récente gagne (fonction créée à l'étape 2)
create trigger settings_keep_latest before insert or update on public.settings
  for each row execute function public.keep_latest();

-- Protection : chacun ne voit que ses réglages
alter table public.settings enable row level security;

create policy "Mes réglages seulement" on public.settings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.settings from anon, authenticated;
grant select, insert, update on public.settings to authenticated;

commit;
