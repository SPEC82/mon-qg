// Synchronisation entre cet appareil et Supabase.
// Principe : on reçoit d'abord ce qui a changé ailleurs, puis on envoie ce qui a changé ici.
// Si la même tâche a été modifiée des deux côtés, la modification la plus récente gagne.

import store from './store.js';
import * as supabase from './supabase.js';
import * as agenda from './agenda.js';

const TABLES = ['settings', 'categories', 'tasks'];
const SEND_DELAY_MS = 400;          // petite attente après une modification
const REFRESH_INTERVAL_MS = 30_000; // vérification régulière quand l'appli est affichée
const LOCKED_DELAY_MS = 5_000;      // l'autre appareil met Google Agenda à jour : on repasse après

// Un échange complet. Renvoie true si des données ont changé ici.
// « remote » et « localStore » sont passés en paramètres pour pouvoir tester sans réseau.
export async function syncAll(remote, localStore, userId) {
  localStore.beginSync(userId);
  let changed = false;
  for (const table of TABLES) {
    const { rows, cursor } = await remote.fetchChanges(table, localStore.getCursor(table));
    changed = localStore.applyRemote(table, rows, cursor) || changed;
    const toSend = localStore.getPending(table);
    if (toSend.length > 0) {
      await remote.sendRows(table, toSend);
      localStore.markPushed(table, toSend);
    }
  }
  return changed;
}

// ---------- État affiché dans les réglages ----------

// name : 'starting', 'signed-out', 'syncing', 'ok', 'offline' ou 'error'
let status = { name: 'starting', email: null, lastSync: null };
let onStatusChange = () => {};
let onDataChange = () => {};
let onAgendaChange = () => {};

export const getSyncStatus = () => status;

function setStatus(changes) {
  status = { ...status, ...changes };
  onStatusChange(status);
}

// ---------- Déclenchement ----------

let running = false;
let askedAgain = false;
let timer = null;

// Lance un échange. S'il y en a déjà un en cours, un autre suivra juste après.
export async function syncNow() {
  clearTimeout(timer);
  if (running) {
    askedAgain = true;
    return;
  }
  running = true;
  try {
    const user = await supabase.getUser();
    if (!user) {
      setStatus({ name: 'signed-out', email: null });
      return;
    }
    setStatus({ name: 'syncing', email: user.email });
    if (store.countPending() > 0) agenda.noteChanges();
    const changed = await syncAll(supabase, store, user.id);
    setStatus({ name: 'ok', lastSync: new Date() });
    if (changed) onDataChange();
    const result = await agenda.syncAgenda();
    onAgendaChange(result);
    if (result === 'locked') timer = setTimeout(syncNow, LOCKED_DELAY_MS);
  } catch (error) {
    console.warn('Synchronisation reportée', error);
    // Erreur avec un code : Supabase a répondu, mais a refusé. Sinon : pas de réseau.
    setStatus({ name: error.code && navigator.onLine ? 'error' : 'offline' });
  } finally {
    running = false;
    if (askedAgain) {
      askedAgain = false;
      syncSoon();
    }
  }
}

function syncSoon() {
  clearTimeout(timer);
  timer = setTimeout(syncNow, SEND_DELAY_MS);
}

// À appeler une fois, au démarrage de l'appli
export function startSync(listeners) {
  onStatusChange = listeners.onStatusChange;
  onDataChange = listeners.onDataChange;
  onAgendaChange = listeners.onAgendaChange;

  store.setLocalChangeListener(() => {
    onStatusChange(status);
    syncSoon();
  });
  window.addEventListener('online', syncNow);
  // Appli rouverte : on récupère les nouveautés. Appli quittée : on envoie sans attendre.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' || store.countPending() > 0 || agenda.getAgenda().dirty) syncNow();
  });
  setInterval(() => {
    if (document.visibilityState === 'visible') syncNow();
  }, REFRESH_INTERVAL_MS);
  // L'appli est ouverte dans un autre onglet, qui vient de modifier les données
  window.addEventListener('storage', (event) => {
    if (!event.key?.startsWith('qg.')) return;
    store.reload();
    agenda.reload();
    onDataChange();
  });
  syncNow();
}

// ---------- Connexion ----------

export const signIn = () => supabase.signInWithGoogle();
export const linkAgenda = () => supabase.signInWithGoogle({ withAgenda: true });

export async function signOut() {
  await supabase.signOut();
  agenda.forgetState();
  setStatus({ name: 'signed-out', email: null });
}
