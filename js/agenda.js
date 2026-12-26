// Google Agenda, côté appli. Le travail est fait par la fonction « agenda » chez Supabase
// (supabase/functions/agenda) ; ici, on décide quand l'appeler et on retient sa réponse.

import * as supabase from './supabase.js';

const STATE_KEY = 'qg.agenda';
const QUEUE_KEY = 'qg.events'; // rendez-vous créés ici, pas encore envoyés à Google

const CHECK_INTERVAL_MS = 10 * 60 * 1000; // sans changement, on vérifie toutes les 10 minutes
const RETRY_AFTER_FAILURE_MS = 60 * 1000;

const EMPTY_STATE = {
  connected: null,          // null : on ne sait pas encore
  expired: false,           // l'autorisation Google a expiré ou a été retirée
  missingPermission: false, // les cases de l'agenda n'ont pas été cochées chez Google
  failed: false,            // le dernier appel n'a pas abouti
  waiting: 0,               // événements encore « à synchroniser »
  busy: [],                 // créneaux déjà pris : [{ start, end }]
  dirty: true,              // des changements n'ont pas encore été signalés à Google
  checkedAt: 0,
};

let state = EMPTY_STATE;
let queue = [];

function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function reload() {
  state = { ...EMPTY_STATE, ...read(STATE_KEY, {}) };
  queue = read(QUEUE_KEY, []);
}

function save(changes) {
  state = { ...state, ...changes };
  localStorage.setItem(STATE_KEY, JSON.stringify(state));
}

function saveQueue(items) {
  queue = items;
  localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export const getAgenda = () => ({ ...state, waiting: state.waiting + queue.length });

// Des tâches, des catégories ou des réglages vont être envoyés : Google Agenda devra suivre
export const noteChanges = () => save({ dirty: true });

// Bouton « Synchroniser » : Google Agenda est vérifié tout de suite
export const checkNow = () => save({ checkedAt: 0 });

// Déconnexion : on oublie l'état, mais pas les rendez-vous en attente
export const forgetState = () => save(EMPTY_STATE);

// ---------- Échanges ----------

function remember(answer) {
  if (answer.locked) { // l'autre appareil est en train de synchroniser : on repassera
    save({ connected: true, failed: false, checkedAt: Date.now() });
    return;
  }
  save({
    connected: answer.connected,
    expired: Boolean(answer.expired),
    missingPermission: Boolean(answer.missingPermission),
    failed: false,
    waiting: answer.waiting ?? 0,
    busy: answer.busy ?? state.busy,
    dirty: Boolean(answer.waiting),
    checkedAt: Date.now(),
  });
}

function isCheckNeeded() {
  const age = Date.now() - state.checkedAt;
  if (age > CHECK_INTERVAL_MS) return true;
  if (state.failed) return age > RETRY_AFTER_FAILURE_MS;
  return Boolean(state.connected) && state.dirty;
}

async function sendAppointments() {
  for (const item of [...queue]) {
    const answer = await supabase.callAgenda({ action: 'event', event: item });
    if (answer.created) saveQueue(queue.filter((other) => other.id !== item.id));
  }
}

// Appelé par js/sync.js après chaque échange réussi avec Supabase.
// Renvoie 'linked' si Google Agenda vient d'être relié, 'refused' si la permission manque,
// 'locked' si l'autre appareil est en train de synchroniser (il faudra repasser).
export async function syncAgenda() {
  try {
    let result = null;
    const refreshToken = await supabase.getGoogleToken();
    if (refreshToken) {
      // Retour de Google : l'autorisation part chez Supabase, puis elle est effacée d'ici
      remember(await supabase.callAgenda({ action: 'connect', refreshToken }));
      await supabase.forgetGoogleToken();
      result = state.connected ? 'linked' : 'refused';
    } else if (isCheckNeeded()) {
      const answer = await supabase.callAgenda({ action: 'sync' });
      remember(answer);
      if (answer.locked) result = 'locked';
    }
    if (state.connected) await sendAppointments();
    return result;
  } catch (error) {
    console.warn('Google Agenda : nouvel essai plus tard', error);
    save({ failed: true, dirty: true, checkedAt: Date.now() });
    return null;
  }
}

// ---------- Rendez-vous ----------

// Ajoute un rendez-vous (pas une tâche) : il part directement dans Google Agenda.
// Sans réseau, il attend ici et partira tout seul.
export function addAppointment({ title, date, time, category_id, duration = 60 }) {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const id = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  saveQueue([...queue, { id, title, date, time, category_id, duration }]);
}

// ---------- Superpositions ----------

const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const clock = (date) => date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

// Ce qui occupe déjà ce créneau, ou null. Simple information, jamais un blocage.
export function findConflict({ due_date, due_time, duration_min = 30 }, tasks, busy = state.busy) {
  if (!due_date || !due_time) return null;
  const start = toMinutes(due_time);
  const task = tasks.find((other) => other.status === 'todo' && other.due_date === due_date && other.due_time
    && toMinutes(other.due_time) < start + duration_min
    && toMinutes(other.due_time) + (other.duration_min ?? 30) > start);
  if (task) return `${task.title}, ${task.due_time}`;

  const from = new Date(`${due_date}T${due_time}:00`);
  const to = new Date(from.getTime() + duration_min * 60000);
  const slot = busy.find((other) => new Date(other.start) < to && new Date(other.end) > from);
  return slot ? `de ${clock(new Date(slot.start))} à ${clock(new Date(slot.end))}` : null;
}

reload();
