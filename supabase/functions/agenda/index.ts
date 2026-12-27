// Fonction « agenda » : le seul endroit qui parle à Google Agenda.
// Elle tourne chez Supabase. L'appli l'appelle (js/agenda.js), la fonction
// « capture » aussi (Siri), et la base l'appelle chaque nuit.
//
// Ce qu'on peut lui demander (champ « action ») :
//   connect : ranger l'autorisation Google donnée par l'utilisateur, puis synchroniser
//   sync    : mettre Google Agenda en accord avec les tâches
//   event   : créer un rendez-vous
//   nightly : la même chose que sync, déclenchée la nuit par la base (tâches reportées)
//
// Un secret est nécessaire : Supabase → Edge Functions → Secrets → GOOGLE_CLIENT_SECRET.
// Pour mettre à jour cette fonction : Supabase → Edge Functions → agenda → Code.

import { createClient } from 'npm:@supabase/supabase-js@2.121.0';
import {
  DEFAULT_SETTINGS, appointmentEvent, currentDay, planChanges, wantedCalendars, wantedEvents,
} from './plan.js';

const GOOGLE_CLIENT_ID = '387279433084-hql1amn38mqn4aptliqub6ep2h4of55r.apps.googleusercontent.com';
const CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.app.created';
const CALENDAR_API = 'https://www.googleapis.com/calendar/v3';

const LOCK_MS = 90 * 1000;       // une seule synchro à la fois par compte
const TIME_BUDGET_MS = 40 * 1000; // au-delà, le reste attend le prochain appel
const BUSY_DAYS = 30;             // créneaux occupés envoyés à l'appli

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-retry-count, traceparent, tracestate, baggage',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// Accès complet à la base : cette clé n'existe que chez Supabase
const secretKey = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default
  ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const database = createClient(Deno.env.get('SUPABASE_URL')!, secretKey!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: CORS_HEADERS });
}

// Renvoie les données d'une requête, ou lève l'erreur
async function rows(query: any) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

// ---------- Google ----------

class GoogleError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

// Échange l'autorisation durable contre un accès valable une heure
async function getAccess(refreshToken: string) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: Deno.env.get('GOOGLE_CLIENT_SECRET') ?? '',
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  const body = await response.json();
  if (!response.ok) throw new GoogleError(response.status, body.error ?? 'token');
  return { token: body.access_token as string, scopes: String(body.scope ?? '').split(' ') };
}

async function google(token: string, method: string, path: string, body?: unknown) {
  const response = await fetch(`${CALENDAR_API}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  if (!response.ok) throw new GoogleError(response.status, `${method} ${path.split('/')[1]} : ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const eventPath = (calendarId: string, eventId = '') =>
  `/calendars/${encodeURIComponent(calendarId)}/events${eventId ? `/${eventId}` : ''}`;

// Crée ou met à jour un événement, qu'il existe déjà ou non
async function writeEvent(token: string, calendarId: string, eventId: string, event: object, exists: boolean) {
  const create = () => google(token, 'POST', eventPath(calendarId), { ...event, id: eventId });
  const update = () => google(token, 'PUT', eventPath(calendarId, eventId), event);
  try {
    await (exists ? update() : create());
  } catch (error) {
    if (exists && error.status === 404) await create();
    else if (!exists && error.status === 409) await update();
    else throw error;
  }
}

async function deleteEvent(token: string, calendarId: string, eventId: string) {
  try {
    await google(token, 'DELETE', eventPath(calendarId, eventId));
  } catch (error) {
    if (![404, 410].includes(error.status)) throw error; // déjà supprimé : c'est ce qu'on voulait
  }
}

// ---------- Synchronisation ----------

// Crée les agendas « QG · … » manquants, et suit les changements de nom.
// La couleur, elle, se choisit dans Google Agenda : avec la permission limitée demandée ici,
// Google refuse de la changer.
// Renvoie { pro: 'identifiant Google', … }
async function prepareCalendars(token: string, userId: string, categories: any[], timeZone: string) {
  const saved = await rows(database.from('google_calendars').select('*').eq('user_id', userId));
  const ids: Record<string, string> = {};
  for (const { key, name } of wantedCalendars(categories)) {
    const before = saved.find((row: any) => row.key === key);
    let calendarId = before?.calendar_id;
    if (before?.name !== name) {
      if (calendarId) await renameCalendar(token, userId, calendarId, name);
      else calendarId = (await google(token, 'POST', '/calendars', { summary: name, timeZone })).id;
      // Enregistré tout de suite : si la suite échoue, l'agenda ne sera pas créé deux fois
      await rows(database.from('google_calendars').upsert({ user_id: userId, key, calendar_id: calendarId, name }));
    }
    ids[key] = calendarId;
  }
  return ids;
}

async function renameCalendar(token: string, userId: string, calendarId: string, name: string) {
  try {
    await google(token, 'PATCH', `/calendars/${encodeURIComponent(calendarId)}`, { summary: name });
  } catch (error) {
    if (error.status === 404) await forgetCalendar(userId, calendarId);
    throw error;
  }
}

// Un agenda « QG · … » a été supprimé dans Google : on l'oublie, il sera recréé au prochain passage
async function forgetCalendar(userId: string, calendarId: string) {
  for (const table of ['google_events', 'google_calendars']) {
    await rows(database.from(table).delete().eq('user_id', userId).eq('calendar_id', calendarId));
  }
}

// Créneaux occupés des prochains jours : seulement des heures, jamais le contenu
async function readBusy(token: string, calendarIds: string[]) {
  const now = Date.now();
  const answer = await google(token, 'POST', '/freeBusy', {
    timeMin: new Date(now).toISOString(),
    timeMax: new Date(now + BUSY_DAYS * 24 * 3600 * 1000).toISOString(),
    items: ['primary', ...calendarIds].map((id) => ({ id })),
  });
  return Object.values(answer.calendars).flatMap((calendar: any) => calendar.busy ?? []);
}

async function loadSettings(userId: string) {
  const [settings] = await rows(database.from('settings')
    .select('review_time, reminder_minutes, timezone').eq('user_id', userId));
  return settings ?? DEFAULT_SETTINGS;
}

// Le travail complet, une fois l'accès obtenu. Renvoie le nombre d'événements encore en attente.
async function updateCalendars(token: string, userId: string) {
  const startedAt = Date.now();
  const [settings, categories, tasks, saved] = await Promise.all([
    loadSettings(userId),
    rows(database.from('categories').select('id, name').eq('user_id', userId)
      .is('deleted_at', null).order('sort_order')),
    rows(database.from('tasks')
      .select('id, title, notes, due_date, due_time, duration_min, category_id, status, deleted_at')
      .eq('user_id', userId).eq('status', 'todo').is('deleted_at', null).not('due_date', 'is', null)
      .order('due_date')),
    rows(database.from('google_events').select('*').eq('user_id', userId)),
  ]);
  const calendarIds = await prepareCalendars(token, userId, categories, settings.timezone);
  const wanted = wantedEvents({ tasks, categories, settings, today: currentDay(new Date(), settings.timezone) });
  const { toDelete, toWrite } = planChanges(wanted, saved, calendarIds);

  let waiting = 0;
  // Un échec n'arrête pas les autres : l'événement reste « à synchroniser »
  const attempt = async (calendarId: string, work: () => Promise<void>) => {
    if (Date.now() - startedAt > TIME_BUDGET_MS) { waiting += 1; return; }
    try {
      await work();
    } catch (error) {
      console.error('Événement en attente', error.message);
      waiting += 1;
      if (error.status === 404) await forgetCalendar(userId, calendarId);
    }
  };
  for (const row of toDelete) {
    await attempt(row.calendar_id, async () => {
      await deleteEvent(token, row.calendar_id, row.event_id);
      await rows(database.from('google_events').delete().eq('user_id', userId).eq('key', row.key));
    });
  }
  for (const item of toWrite) {
    await attempt(item.calendarId, async () => {
      if (item.oldCalendarId) await deleteEvent(token, item.oldCalendarId, item.eventId);
      await writeEvent(token, item.calendarId, item.eventId, item.event, item.exists);
      await rows(database.from('google_events').upsert({
        user_id: userId, key: item.key, calendar_id: item.calendarId,
        event_id: item.eventId, fingerprint: item.fingerprint,
      }));
    });
  }
  const busy = await readBusy(token, Object.values(calendarIds)).catch(() => null);
  return { waiting, busy };
}

// Synchronise un compte. Réponse : { connected, expired?, locked?, waiting?, busy? }
async function sync(userId: string) {
  const [account] = await rows(database.from('google_tokens').select('*').eq('user_id', userId));
  if (!account) return { connected: false };
  if (account.expired) return { connected: false, expired: true };

  // Une seule synchro à la fois : l'iPhone et le PC peuvent appeler en même temps
  const now = new Date();
  const locked = await rows(database.from('google_tokens')
    .update({ locked_until: new Date(now.getTime() + LOCK_MS).toISOString() })
    .eq('user_id', userId).lt('locked_until', now.toISOString()).select('user_id'));
  if (locked.length === 0) return { connected: true, locked: true };

  try {
    const { token } = await getAccess(account.refresh_token);
    return { connected: true, ...await updateCalendars(token, userId) };
  } catch (error) {
    // L'autorisation a été retirée ou a expiré : il faudra relier l'agenda à nouveau
    if (error.message !== 'invalid_grant') throw error;
    await rows(database.from('google_tokens').update({ expired: true }).eq('user_id', userId));
    return { connected: false, expired: true };
  } finally {
    await database.from('google_tokens').update({ locked_until: now.toISOString() }).eq('user_id', userId);
  }
}

// ---------- Actions ----------

// Range l'autorisation Google. Aucun navigateur ne peut relire cette table.
async function connect(userId: string, refreshToken: unknown) {
  if (typeof refreshToken !== 'string' || !refreshToken) return reply({ error: 'token' }, 400);
  const { scopes } = await getAccess(refreshToken);
  if (!scopes.includes(CALENDAR_SCOPE)) return reply({ connected: false, missingPermission: true });
  await rows(database.from('google_tokens').upsert({
    user_id: userId, refresh_token: refreshToken, expired: false, locked_until: new Date(0).toISOString(),
  }));
  // L'autorisation est rangée : même si Google cale ensuite, l'appli doit l'effacer de l'appareil
  return reply(await sync(userId).catch((error) => {
    console.error('Première synchro à refaire', error.message);
    return { connected: true, waiting: 1 };
  }));
}

// Crée un rendez-vous. L'identifiant vient de l'appli : renvoyer deux fois ne crée pas de doublon.
async function addAppointment(userId: string, item: any) {
  const valid = /^[0-9a-f]{32}$/.test(item?.id) && typeof item.title === 'string' && item.title
    && /^\d{4}-\d\d-\d\d$/.test(item.date) && (!item.time || /^\d\d:\d\d$/.test(item.time));
  if (!valid) return reply({ error: 'event' }, 400);
  const [account] = await rows(database.from('google_tokens').select('refresh_token, expired').eq('user_id', userId));
  if (!account || account.expired) return reply({ connected: false, expired: Boolean(account) });
  const [calendar] = await rows(database.from('google_calendars').select('calendar_id')
    .eq('user_id', userId).eq('key', String(item.category_id)));
  if (!calendar) return reply({ error: 'calendar' }, 409); // l'agenda sera créé par la prochaine synchro
  const { token } = await getAccess(account.refresh_token);
  const event = appointmentEvent({ ...item, duration: Number(item.duration) || 60 }, await loadSettings(userId));
  await writeEvent(token, calendar.calendar_id, item.id, event, false);
  return reply({ connected: true, created: true });
}

// Appel de la nuit : la base donne un ticket à usage unique, valable 5 minutes
async function nightly(ticket: unknown) {
  if (typeof ticket !== 'string' || !/^[0-9a-f-]{36}$/.test(ticket)) return reply({ error: 'ticket' }, 401);
  const used = await rows(database.from('nightly_tickets').delete().eq('id', ticket)
    .gt('created_at', new Date(Date.now() - 5 * 60 * 1000).toISOString()).select('id'));
  if (used.length === 0) return reply({ error: 'ticket' }, 401);
  const accounts = await rows(database.from('google_tokens').select('user_id').eq('expired', false));
  let waiting = 0;
  for (const { user_id } of accounts) waiting += (await sync(user_id) as any).waiting ?? 0;
  return reply({ accounts: accounts.length, waiting });
}

// Le compte concerné : celui du jeton de connexion envoyé par l'appli, ou celui que donne la
// fonction « capture ». Elle seule peut le faire : elle connaît la clé secrète de Supabase.
async function getUserId(request: Request, body: any) {
  if (request.headers.get('apikey') === secretKey) return body.userId ?? null;
  const jwt = request.headers.get('Authorization')?.replace(/^Bearer /, '');
  if (!jwt) return null;
  const { data } = await database.auth.getUser(jwt);
  return data?.user?.id ?? null;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  try {
    const body = await request.json().catch(() => ({}));
    if (body.action === 'nightly') return await nightly(body.ticket);
    const userId = await getUserId(request, body);
    if (!userId) return reply({ error: 'connexion' }, 401);
    if (body.action === 'connect') return await connect(userId, body.refreshToken);
    if (body.action === 'sync') return reply(await sync(userId));
    if (body.action === 'event') return await addAppointment(userId, body.event);
    return reply({ error: 'action' }, 400);
  } catch (error) {
    // Le détail reste dans les journaux de Supabase, jamais dans la réponse
    console.error('Erreur', error.message);
    return reply({ error: 'google' }, 502);
  }
});
