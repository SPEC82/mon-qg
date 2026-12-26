-- Étape 4 : tables de Google Agenda.
-- À exécuter UNE fois : Supabase → SQL Editor → coller tout le fichier → Run.
-- Aucun navigateur ne peut lire ces tables, même connecté : seule la fonction « agenda » y accède.

begin;

-- L'autorisation donnée par Google
create table public.google_tokens (
  user_id uuid primary key references auth.users (id) on delete cascade,
  refresh_token text not null,
  expired boolean not null default false,             -- vrai si Google refuse l'autorisation
  locked_until timestamptz not null default 'epoch'   -- une seule synchro à la fois
);

-- Les agendas « QG · … » créés dans Google
create table public.google_calendars (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,                                  -- catégorie, ou 'bilan'
  calendar_id text not null,
  name text,
  primary key (user_id, key)
);

-- Les événements écrits dans Google. fingerprint : leur contenu, pour voir ce qui a changé
create table public.google_events (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,                                  -- identifiant de la tâche, ou 'bilan'
  calendar_id text not null,
  event_id text not null,
  fingerprint text not null,
  primary key (user_id, key)
);

-- Protection activée et aucune règle d'accès : tout est refusé aux navigateurs
alter table public.google_tokens enable row level security;
alter table public.google_calendars enable row level security;
alter table public.google_events enable row level security;

revoke all on public.google_tokens, public.google_calendars, public.google_events
  from anon, authenticated;
grant select, insert, update, delete
  on public.google_tokens, public.google_calendars, public.google_events
  to service_role;
grant select on public.tasks, public.categories, public.settings to service_role;

-- Les colonnes gcal_event_id, sync_state, gcal_calendar_id et review_gcal_event_id, prévues aux
-- étapes 2 et 3, ne servent pas : les tables ci-dessus les remplacent.

commit;
