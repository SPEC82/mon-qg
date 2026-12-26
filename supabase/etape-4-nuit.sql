-- Étape 4 : passage automatique de la nuit.
-- Vers 4 h 15 (5 h 15 en été), la base demande à la fonction « agenda » de replacer les tâches
-- non faites au nouveau jour dans Google Agenda, même si l'appli n'a pas été ouverte.
-- À exécuter UNE fois : Supabase → SQL Editor → coller tout le fichier → Run.
-- Pour l'arrêter : select cron.unschedule('qg-nuit');

begin;

-- Tickets à usage unique pour l'appel de la nuit
create table public.nightly_tickets (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

alter table public.nightly_tickets enable row level security;
revoke all on public.nightly_tickets from anon, authenticated;
grant select, insert, update, delete on public.nightly_tickets to service_role;

create extension if not exists pg_cron;
create extension if not exists pg_net;

create function public.start_nightly_sync() returns void
language plpgsql security definer set search_path = '' as $$
declare
  ticket uuid;
begin
  delete from public.nightly_tickets;
  insert into public.nightly_tickets default values returning id into ticket;
  -- La clé ci-dessous est la clé publique de l'appli, pas un secret
  perform net.http_post(
    url := 'https://htxcxvpjdemrfqldcray.supabase.co/functions/v1/agenda',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'apikey', 'sb_publishable_JIbrc1ngNfVdau6iMngNUw_gMC676h7'),
    body := jsonb_build_object('action', 'nightly', 'ticket', ticket),
    timeout_milliseconds := 60000);
end;
$$;

revoke execute on function public.start_nightly_sync() from public, anon, authenticated;

-- 3 h 15 en temps universel : 4 h 15 à Paris en hiver, 5 h 15 en été
select cron.schedule('qg-nuit', '15 3 * * *', 'select public.start_nightly_sync()');

commit;
