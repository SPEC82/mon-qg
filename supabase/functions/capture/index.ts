// Fonction « capture » : ajoute ce qui est dicté à Siri, ou tapé depuis le widget Raccourcis.
// Elle tourne chez Supabase et répond par une phrase courte, que Siri lit.
//
// Ce qu'elle reçoit (JSON, méthode POST) :
//   jeton : le jeton « Siri » créé dans les réglages de l'appli
//   texte : « Réviser TOEIC vendredi 18h »
//   type  : « événement » pour un rendez-vous ; vide, absent ou « tâche » pour une tâche
//
// L'analyse de la phrase est celle de l'appli : js/parser.js, lu sur GitHub au moment où la
// fonction est mise en ligne. Si tu modifies js/parser.js : git push, puis « Deploy updates ».
// Réglage obligatoire chez Supabase : « Verify JWT » désactivé (la fonction vérifie le jeton).

import { createClient } from 'npm:@supabase/supabase-js@2.121.0';
import { DEFAULT_DURATION_MIN, DEFAULT_SETTINGS } from 'https://raw.githubusercontent.com/SPEC82/mon-qg/main/js/config.js';
import { inTimeZone } from 'https://raw.githubusercontent.com/SPEC82/mon-qg/main/js/dates.js';
import { normalize, parseQuickInput, speakAdded } from 'https://raw.githubusercontent.com/SPEC82/mon-qg/main/js/parser.js';

declare const EdgeRuntime: any; // fourni par Supabase

const MAX_LENGTH = 300;
const LOCKED_DELAY_MS = 5000; // Google Agenda est déjà en cours de mise à jour : on repasse après
const MAX_ATTEMPTS = 6;

// Accès complet à la base : cette clé n'existe que chez Supabase
const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const secretKey = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default
  ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const database = createClient(supabaseUrl, secretKey!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Réponse en texte simple : le raccourci n'a plus qu'à l'afficher
const say = (text: string, status = 200) => new Response(text, {
  status, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
});

// Renvoie les données d'une requête, ou lève l'erreur
async function rows(query: any) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

// Le compte à qui appartient ce jeton, ou null
async function findOwner(token: string) {
  if (!token) return null;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  const hash = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const [found] = await rows(database.from('personal_tokens').select('user_id')
    .eq('token_hash', hash).eq('label', 'siri').is('revoked_at', null));
  return found?.user_id ?? null;
}

// Les noms des champs sont tapés à la main dans Raccourcis : majuscules et accents ne comptent pas
function readFields(body: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(body ?? {})
    .map(([key, value]) => [normalize(key).trim(), String(value ?? '').trim()]));
}

// ---------- Google Agenda (par la fonction « agenda ») ----------

async function callAgenda(body: object) {
  const response = await fetch(`${supabaseUrl}/functions/v1/agenda`, {
    method: 'POST',
    headers: { apikey: secretKey!, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`agenda ${response.status} : ${(await response.text()).slice(0, 200)}`);
  return await response.json();
}

// Met les événements à jour. En cas d'échec, la mise à jour de la nuit s'en charge.
async function updateAgenda(userId: string) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const { locked } = await callAgenda({ action: 'sync', userId });
    if (!locked) return;
    await new Promise((resolve) => setTimeout(resolve, LOCKED_DELAY_MS));
  }
}

// ---------- Ajouter ----------

async function addTask(userId: string, parsed: any, now: Date) {
  const timestamp = new Date().toISOString();
  await rows(database.from('tasks').insert({
    ...parsed,
    id: crypto.randomUUID(),
    user_id: userId,
    duration_min: DEFAULT_DURATION_MIN,
    source: 'siri',
    created_at: timestamp,
    updated_at: timestamp,
  }));
  // Siri répond tout de suite, l'agenda suit quelques secondes après
  if (parsed.due_date) {
    EdgeRuntime.waitUntil(updateAgenda(userId).catch((error) => console.error('Agenda en attente', error.message)));
  }
  return say(speakAdded(parsed, now));
}

async function addEvent(userId: string, parsed: any, now: Date) {
  if (!parsed.due_date) return say('Il me faut une date. Par exemple : dentiste vendredi 14 heures.', 400);
  const answer = await callAgenda({
    action: 'event',
    userId,
    event: {
      id: crypto.randomUUID().replaceAll('-', ''),
      title: parsed.title, date: parsed.due_date, time: parsed.due_time, category_id: parsed.category_id,
    },
  });
  if (!answer.created) return say("Google Agenda n'est plus relié. Ouvre les réglages de QG.", 409);
  return say(speakAdded(parsed, now, { isEvent: true }));
}

Deno.serve(async (request) => {
  try {
    const fields = readFields(await request.json().catch(() => ({})));
    const userId = await findOwner(fields.jeton);
    if (!userId) return say("Ce jeton ne marche pas. Crée-en un nouveau dans les réglages de QG.", 403);
    const text = (fields.texte ?? '').slice(0, MAX_LENGTH);
    if (!text) return say("Je n'ai rien entendu. Réessaie.", 400);

    const [categories, [settings]] = await Promise.all([
      rows(database.from('categories').select('id, name, keywords').eq('user_id', userId)
        .is('deleted_at', null).order('sort_order')),
      rows(database.from('settings').select('timezone').eq('user_id', userId)),
    ]);
    const now = inTimeZone(new Date(), settings?.timezone ?? DEFAULT_SETTINGS.timezone);
    const parsed = parseQuickInput(text, { categories, now });
    const isEvent = Boolean(fields.type) && !normalize(fields.type).startsWith('t');
    return await (isEvent ? addEvent : addTask)(userId, parsed, now);
  } catch (error) {
    // Le détail reste dans les journaux de Supabase, jamais dans la réponse
    console.error('Erreur', error.message);
    return say("Ça n'a pas marché, rien n'est ajouté. Réessaie dans un instant.", 502);
  }
});
