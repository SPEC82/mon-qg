// Fonction « widget » : donne au widget « Ma journée » les 3 priorités du jour et le nombre de
// tâches restantes. Elle lit seulement, et ne modifie rien.
//
// Ce qu'elle reçoit (JSON, méthode POST) : { jeton: 'le jeton « widget » créé dans les réglages' }
//
// Le choix des priorités est celui de l'appli : js/day.js, lu sur GitHub au moment où la
// fonction est mise en ligne. Si tu modifies js/day.js : git push, puis « Deploy updates ».
// Réglage obligatoire chez Supabase : « Verify JWT » désactivé (la fonction vérifie le jeton).

import { createClient } from 'npm:@supabase/supabase-js@2.121.0';
import { DEFAULT_SETTINGS } from 'https://raw.githubusercontent.com/SPEC82/mon-qg/main/js/config.js';
import { inTimeZone, toISODate } from 'https://raw.githubusercontent.com/SPEC82/mon-qg/main/js/dates.js';
import { buildWidgetDay } from 'https://raw.githubusercontent.com/SPEC82/mon-qg/main/js/day.js';

const TWO_DAYS_MS = 48 * 3600 * 1000;

// Accès complet à la base : cette clé n'existe que chez Supabase
const secretKey = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default
  ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const database = createClient(Deno.env.get('SUPABASE_URL')!, secretKey!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Renvoie les données d'une requête, ou lève l'erreur
async function rows(query: any) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

// Le compte à qui appartient ce jeton, ou null
async function findOwner(token: unknown) {
  if (typeof token !== 'string' || !token) return null;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token.trim()));
  const hash = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  const [found] = await rows(database.from('personal_tokens').select('user_id')
    .eq('token_hash', hash).eq('label', 'widget').is('revoked_at', null));
  return found?.user_id ?? null;
}

async function readDay(userId: string) {
  const [settings] = await rows(database.from('settings').select('timezone').eq('user_id', userId));
  const timeZone = settings?.timezone ?? DEFAULT_SETTINGS.timezone;
  const now = inTimeZone(new Date(), timeZone);
  const [categories, tasks] = await Promise.all([
    rows(database.from('categories').select('id, color').eq('user_id', userId).is('deleted_at', null)),
    // Tout ce qui est à faire jusqu'à aujourd'hui, et ce qui vient d'être fait
    rows(database.from('tasks')
      .select('title, due_date, due_time, priority, category_id, status, is_top3, done_at, created_at')
      .eq('user_id', userId).is('deleted_at', null).lte('due_date', toISODate(now))
      .or(`status.eq.todo,done_at.gte.${new Date(Date.now() - TWO_DAYS_MS).toISOString()}`)),
  ]);
  return buildWidgetDay({
    // Au format de l'appli : 18:00:00 → 18:00, et l'heure de Paris pour « fait aujourd'hui »
    tasks: tasks.map((task: any) => ({
      ...task,
      due_time: task.due_time?.slice(0, 5) ?? null,
      done_at: task.done_at && inTimeZone(new Date(task.done_at), timeZone).toISOString(),
    })),
    categories,
    now,
  });
}

Deno.serve(async (request) => {
  try {
    const body = await request.json().catch(() => ({}));
    const userId = await findOwner(body?.jeton);
    if (!userId) return Response.json({ error: 'jeton' }, { status: 403 });
    return Response.json(await readDay(userId));
  } catch (error) {
    // Le détail reste dans les journaux de Supabase, jamais dans la réponse
    console.error('Erreur', error.message);
    return Response.json({ error: 'lecture' }, { status: 502 });
  }
});
