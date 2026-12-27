// Tout ce qui parle à Supabase : connexion avec Google, lecture et envoi des lignes.
// Les autres fichiers n'ont pas besoin de savoir comment Supabase fonctionne.

import { SUPABASE_URL, SUPABASE_KEY, SUPABASE_LIBRARY } from './config.js';

// Lignes reçues par paquet (Supabase en renvoie 1000 au maximum)
const PAGE_SIZE = 1000;

// On redemande toujours les 10 dernières secondes déjà reçues, par sécurité
const OVERLAP_MS = 10 * 1000;

// Réseau trop faible : on abandonne au bout de 15 secondes, et on réessaiera plus tard
const REQUEST_TIMEOUT_MS = 15 * 1000;
const AGENDA_TIMEOUT_MS = 60 * 1000; // la première fois, il faut créer tous les agendas

// Permissions demandées pour l'agenda, les plus limitées possible : gérer seulement les
// agendas créés par l'appli, et voir les heures occupées des autres (jamais leur contenu)
const AGENDA_SCOPES = [
  'https://www.googleapis.com/auth/calendar.app.created',
  'https://www.googleapis.com/auth/calendar.freebusy',
];

// Pour chaque table : les colonnes échangées, et ce qui identifie une ligne
const TABLES = {
  settings: {
    key: 'user_id,id',
    columns: ['id', 'review_time', 'light_mode', 'reminder_minutes', 'timezone', 'last_review_day',
      'updated_at', 'deleted_at'],
  },
  categories: {
    key: 'user_id,id',
    columns: ['id', 'name', 'color', 'keywords', 'sort_order', 'updated_at', 'deleted_at'],
  },
  tasks: {
    key: 'id',
    columns: ['id', 'title', 'notes', 'due_date', 'due_time', 'duration_min', 'priority',
      'category_id', 'status', 'is_top3', 'postpone_count', 'done_at', 'source',
      'created_at', 'updated_at', 'deleted_at'],
  },
};

const TIMESTAMPS = ['created_at', 'updated_at', 'deleted_at', 'done_at'];
const TIMES = ['due_time', 'review_time'];

// ---------- Chargement ----------

let clientPromise = null;

function loadLibrary() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SUPABASE_LIBRARY.url;
    script.integrity = SUPABASE_LIBRARY.integrity;
    script.crossOrigin = 'anonymous';
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error('Bibliothèque Supabase non chargée'));
    };
    document.head.append(script);
  });
}

function fetchWithTimeout(url, options = {}) {
  return fetch(url, { ...options, signal: options.signal ?? AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
}

// Charge la bibliothèque une seule fois. En cas d'échec (pas de réseau), on pourra réessayer.
function getClient() {
  clientPromise ??= loadLibrary()
    .then(() => window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { flowType: 'pkce' }, // méthode de connexion conseillée pour une appli web
      global: { fetch: fetchWithTimeout },
    }))
    .catch((error) => {
      clientPromise = null;
      throw error;
    });
  return clientPromise;
}

// ---------- Connexion ----------

// Le compte connecté ({ id, email }), ou null. Lève une erreur si le réseau manque.
export async function getUser() {
  const client = await getClient();
  const { data, error } = await client.auth.getSession();
  if (data?.session) return { id: data.session.user.id, email: data.session.user.email };
  if (error && window.supabase.isAuthRetryableFetchError(error)) throw error;
  return null;
}

// Ouvre la page de connexion de Google, qui revient ensuite sur l'appli.
// withAgenda : demande aussi l'accès à l'agenda (durable, d'où « offline » et « consent »).
export async function signInWithGoogle({ withAgenda = false } = {}) {
  const client = await getClient();
  const agendaOptions = {
    scopes: AGENDA_SCOPES.join(' '),
    queryParams: { access_type: 'offline', prompt: 'consent' },
  };
  const { error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: new URL('./', location.href).href, ...(withAgenda ? agendaOptions : {}) },
  });
  if (error) throw error;
}

// ---------- Google Agenda ----------

// L'autorisation durable de Google n'est visible ici qu'au retour de sa page de connexion.
// js/agenda.js l'envoie aussitôt à Supabase, puis l'efface de cet appareil.
export async function getGoogleToken() {
  const client = await getClient();
  const { data } = await client.auth.getSession();
  return data?.session?.provider_refresh_token ?? null;
}

// Renouveler la session suffit : la nouvelle ne contient plus l'autorisation de Google
export async function forgetGoogleToken() {
  const client = await getClient();
  const { error } = await client.auth.refreshSession();
  if (error) throw error;
}

// Appelle la fonction « agenda » chez Supabase
export async function callAgenda(body) {
  const client = await getClient();
  const { data, error } = await client.functions.invoke('agenda', {
    body, signal: AbortSignal.timeout(AGENDA_TIMEOUT_MS),
  });
  if (error) throw error;
  return data;
}

// ---------- Jetons personnels (js/tokens.js) ----------

// Les jetons qui marchent encore. Leur empreinte n'est pas lisible depuis l'appli.
export async function listTokens() {
  const client = await getClient();
  const { data, error } = await client.from('personal_tokens')
    .select('label, created_at').is('revoked_at', null).order('created_at');
  if (error) throw error;
  return data;
}

export async function saveToken(label, hash) {
  const client = await getClient();
  const { error } = await client.from('personal_tokens').insert({ label, token_hash: hash });
  if (error) throw error;
}

export async function revokeTokens(label) {
  const client = await getClient();
  const { error } = await client.from('personal_tokens')
    .update({ revoked_at: new Date().toISOString() }).eq('label', label).is('revoked_at', null);
  if (error) throw error;
}

// ---------- Déconnexion ----------

// Déconnecte cet appareil seulement
export async function signOut() {
  const client = await getClient();
  const { error } = await client.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

// ---------- Lecture et envoi ----------

// Met une ligne de la base au format de l'appli
export function fromDatabase(table, row) {
  const local = {};
  for (const column of TABLES[table].columns) {
    const value = row[column];
    if (value && TIMESTAMPS.includes(column)) local[column] = new Date(value).toISOString();
    else if (value && TIMES.includes(column)) local[column] = value.slice(0, 5); // 18:00:00 → 18:00
    else local[column] = value;
  }
  return local;
}

// Ne garde que les colonnes de la base
export function toDatabase(table, row) {
  return Object.fromEntries(TABLES[table].columns.map((column) => [column, row[column] ?? null]));
}

// Lignes changées depuis la dernière fois (toutes si cursor est vide).
// Renvoie aussi le nouveau repère (cursor), à redonner la prochaine fois.
export async function fetchChanges(table, cursor) {
  const client = await getClient();
  const rows = [];
  let newCursor = cursor;
  for (let from = 0; ; from += PAGE_SIZE) {
    let query = client.from(table).select([...TABLES[table].columns, 'synced_at'].join(','));
    if (cursor) query = query.gt('synced_at', new Date(Date.parse(cursor) - OVERLAP_MS).toISOString());
    const { data, error } = await query
      .order('synced_at').order('id')
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    rows.push(...data.map((row) => fromDatabase(table, row)));
    if (data.length) newCursor = data.at(-1).synced_at;
    if (data.length < PAGE_SIZE) return { rows, cursor: newCursor };
  }
}

// Envoie des lignes : ajoutées si elles sont nouvelles, mises à jour sinon
export async function sendRows(table, rows) {
  const client = await getClient();
  const { error } = await client.from(table)
    .upsert(rows.map((row) => toDatabase(table, row)), { onConflict: TABLES[table].key });
  if (error) throw error;
}
