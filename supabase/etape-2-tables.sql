-- Étape 2 : tables des catégories et des tâches.
-- À exécuter UNE fois : Supabase → SQL Editor → coller tout le fichier → Run.
--
-- Protection (Row Level Security) : chaque ligne porte l'identifiant de son
-- propriétaire (user_id), et la base refuse de montrer ou de modifier les lignes
-- d'un autre compte. Sans connexion, on ne voit rien.

begin;

-- ---------- Tables ----------

create table public.categories (
  id text not null,                         -- 'pro', 'etudes', 'sport', 'perso'…
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  color text not null,
  keywords text[] not null default '{}',
  sort_order integer not null default 0,
  gcal_calendar_id text,                    -- étape 4 : agenda Google de la catégorie
  updated_at timestamptz not null,          -- dernière modification, donnée par l'appareil
  deleted_at timestamptz,                   -- rempli si la ligne a été supprimée
  synced_at timestamptz not null default now(), -- dernière arrivée ici, donnée par la base
  primary key (user_id, id)
);

create table public.tasks (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null,
  notes text not null default '',
  due_date date,
  due_time time,
  duration_min integer not null default 30,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'urgent')),
  category_id text,
  status text not null default 'todo' check (status in ('todo', 'done')),
  is_top3 boolean not null default false,
  postpone_count integer not null default 0,
  done_at timestamptz,
  source text not null default 'app' check (source in ('app', 'siri', 'widget', 'paste')),
  gcal_event_id text,                       -- étape 4 : événement Google de la tâche
  sync_state text not null default 'pending' check (sync_state in ('ok', 'pending', 'error')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default now()
);

-- Pour retrouver vite « ce qui a changé depuis la dernière fois »
create index tasks_user_synced on public.tasks (user_id, synced_at);

-- ---------- Règle de synchro : la modification la plus récente gagne ----------

create function public.keep_latest() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- Un appareil resté hors connexion envoie une vieille version : on l'ignore
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;
  new.synced_at := clock_timestamp();
  return new;
end;
$$;

create trigger categories_keep_latest before insert or update on public.categories
  for each row execute function public.keep_latest();
create trigger tasks_keep_latest before insert or update on public.tasks
  for each row execute function public.keep_latest();

-- ---------- Protection : chacun ne voit que ses lignes ----------

alter table public.categories enable row level security;
alter table public.tasks enable row level security;

create policy "Mes catégories seulement" on public.categories
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Mes tâches seulement" on public.tasks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Sans connexion : aucun accès. Connecté : lire, ajouter, modifier.
-- (Une suppression est une modification : elle remplit deleted_at.)
revoke all on public.categories, public.tasks from anon, authenticated;
grant select, insert, update on public.categories, public.tasks to authenticated;

commit;
