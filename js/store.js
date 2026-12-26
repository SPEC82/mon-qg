// Stockage des données sur cet appareil (localStorage du navigateur).
// L'appli lit et écrit toujours ici : elle marche donc sans réseau.
// js/sync.js échange ensuite ces données avec Supabase. Pour ça, le stockage retient
// aussi ce qui reste à envoyer (« pending »).

import {
  DEFAULT_CATEGORIES, DEFAULT_CATEGORY_ID, DEFAULT_DURATION_MIN, DEFAULT_SETTINGS,
} from './config.js';
import { todayISO, daysBetween } from './dates.js';

const KEYS = {
  tasks: 'qg.tasks',
  categories: 'qg.categories',
  settings: 'qg.settings',
  pending: 'qg.pending', // identifiants des lignes modifiées, pas encore envoyées
  sync: 'qg.sync',       // compte connecté, et jusqu'où on a déjà reçu
};

// Date d'une catégorie jamais modifiée : toute modification est plus récente
const NEVER = new Date(0).toISOString();

// Identifiant unique pour une nouvelle tâche
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // Anciens navigateurs : même format, fabriqué à la main
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

// Date de modification : toujours plus récente que la précédente,
// même si l'horloge de l'autre appareil avance un peu
function nextTimestamp(previous = NEVER) {
  return new Date(Math.max(Date.now(), Date.parse(previous) + 1)).toISOString();
}

// Catégories de départ, ou catégories enregistrées avant l'étape 2 (sans date)
function prepareCategories(saved) {
  return (saved ?? DEFAULT_CATEGORIES).map((category, index) => {
    const original = DEFAULT_CATEGORIES.find((c) => c.id === category.id);
    const edited = String(category.keywords) !== String(original?.keywords);
    return {
      ...category,
      keywords: [...(category.keywords ?? [])],
      sort_order: category.sort_order ?? index,
      updated_at: category.updated_at ?? (edited ? new Date().toISOString() : NEVER),
      deleted_at: category.deleted_at ?? null,
    };
  });
}

// Les réglages tiennent en une seule ligne, toujours nommée « main »
function defaultSettings() {
  return [{ id: 'main', ...DEFAULT_SETTINGS, updated_at: NEVER, deleted_at: null }];
}

// Rien à envoyer, pour chaque table
const emptyPending = () => ({ tasks: [], categories: [], settings: [] });

// Crée un stockage. L'appli utilise localStorage ; les tests utilisent une mémoire à part.
export function createStore(storage) {
  let rows = { tasks: [], categories: [], settings: [] };
  let pending = emptyPending();
  let sync = { userId: null, cursors: {} };
  let onLocalChange = () => {};

  function read(key, fallback) {
    try {
      const raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.error(`Lecture impossible : ${key}`, error);
      return fallback;
    }
  }

  function write(key, value) {
    try {
      storage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error(`Enregistrement impossible : ${key}`, error);
      alert("Impossible d'enregistrer sur cet appareil (mémoire pleine ou navigation privée).");
    }
  }

  // (Re)charge tout depuis l'appareil : au démarrage, ou si un autre onglet a changé les données
  function reload() {
    rows = {
      tasks: read(KEYS.tasks, []),
      categories: prepareCategories(read(KEYS.categories, null)),
      settings: read(KEYS.settings, null) ?? defaultSettings(),
    };
    pending = { ...emptyPending(), ...read(KEYS.pending, {}) };
    sync = { userId: null, cursors: {}, ...read(KEYS.sync, {}) };
    // Premier lancement avec des réglages : on les enregistre, et on les enverra
    if (read(KEYS.settings, null) === null) {
      pending.settings = ['main'];
      saveRows('settings');
      write(KEYS.pending, pending);
    }
  }

  function saveRows(table) {
    write(KEYS[table], rows[table]);
  }

  // Une ligne vient d'être modifiée ici : on l'enregistre et on la met dans la file d'envoi
  function commit(table, row) {
    if (!pending[table].includes(row.id)) pending[table].push(row.id);
    write(KEYS.pending, pending);
    saveRows(table);
    onLocalChange();
  }

  function forgetPending(table, id) {
    pending[table] = pending[table].filter((pendingId) => pendingId !== id);
  }

  function findRow(table, id) {
    return rows[table].find((row) => row.id === id && !row.deleted_at);
  }

  // ---------- Lecture ----------

  const getTasks = () => rows.tasks.filter((task) => !task.deleted_at);
  const getTask = (id) => findRow('tasks', id);
  const getCategories = () => rows.categories
    .filter((category) => !category.deleted_at)
    .sort((a, b) => a.sort_order - b.sort_order);
  const getCategory = (id) => findRow('categories', id);

  // ---------- Modification des tâches ----------

  // Crée une tâche. Seul le titre est obligatoire : tout le reste a une valeur par défaut.
  function addTask(fields) {
    const now = new Date().toISOString();
    const task = {
      id: newId(),
      title: fields.title,
      notes: fields.notes ?? '',
      due_date: fields.due_date ?? null,
      due_time: fields.due_time ?? null,
      duration_min: fields.duration_min ?? DEFAULT_DURATION_MIN,
      priority: fields.priority ?? 'medium',
      category_id: fields.category_id ?? DEFAULT_CATEGORY_ID,
      status: 'todo',
      is_top3: false,
      postpone_count: 0,
      done_at: null,
      source: fields.source ?? 'app',
      created_at: now,
      updated_at: now,
      deleted_at: null,
    };
    rows.tasks.push(task);
    commit('tasks', task);
    return task;
  }

  // Modifie certains champs d'une tâche
  function updateTask(id, changes) {
    const task = getTask(id);
    if (!task) return;
    Object.assign(task, changes, { updated_at: nextTimestamp(task.updated_at) });
    commit('tasks', task);
  }

  // Supprime une tâche. Elle est d'abord marquée « supprimée », pour que l'autre
  // appareil l'apprenne ; elle est effacée d'ici une fois l'information envoyée.
  function removeTask(id) {
    updateTask(id, { deleted_at: new Date().toISOString() });
  }

  // Coche ou décoche une tâche
  function toggleDone(id) {
    const task = getTask(id);
    if (!task) return;
    const done = task.status !== 'done';
    updateTask(id, {
      status: done ? 'done' : 'todo',
      done_at: done ? new Date().toISOString() : null,
    });
  }

  // Report automatique : les tâches non faites d'un jour passé glissent à aujourd'hui,
  // sans message. On compte les jours de report : le bilan s'en sert (js/review.js).
  // Chaque appareil fait le même calcul de son côté : ce n'est pas une modification à
  // envoyer. Sinon, un appareil resté fermé pourrait effacer ce qui a été coché ailleurs.
  function rollOverTasks(today = todayISO()) {
    let moved = 0;
    for (const task of getTasks()) {
      if (task.status === 'todo' && task.due_date && task.due_date < today) {
        task.postpone_count = (task.postpone_count ?? 0) + daysBetween(task.due_date, today);
        task.due_date = today;
        moved += 1;
      }
    }
    if (moved > 0) saveRows('tasks');
    return moved;
  }

  // ---------- Catégories ----------

  // Change le nom, la couleur ou les mots-clés
  function updateCategory(id, changes) {
    const category = getCategory(id);
    if (!category) return;
    Object.assign(category, changes, { updated_at: nextTimestamp(category.updated_at) });
    commit('categories', category);
  }

  // ---------- Réglages ----------

  const getSettings = () => rows.settings[0];

  function updateSettings(changes) {
    const settings = getSettings();
    Object.assign(settings, changes, { updated_at: nextTimestamp(settings.updated_at) });
    commit('settings', settings);
  }

  // ---------- Synchronisation (utilisé par js/sync.js) ----------

  // Première connexion de cet appareil à ce compte : tout ce qui est ici est à envoyer
  function beginSync(userId) {
    if (sync.userId === userId) return;
    sync = { userId, cursors: {} };
    for (const table of Object.keys(rows)) {
      pending[table] = rows[table].map((row) => row.id);
      saveRows(table);
    }
    write(KEYS.pending, pending);
    write(KEYS.sync, sync);
  }

  // Jusqu'où cet appareil a déjà reçu les changements d'une table
  const getCursor = (table) => sync.cursors[table] ?? null;

  // Range ce qui arrive de Supabase. La version la plus récente gagne.
  function applyRemote(table, remoteRows, cursor) {
    let changed = false;
    for (const remote of remoteRows) {
      const index = rows[table].findIndex((row) => row.id === remote.id);
      if (index !== -1 && rows[table][index].updated_at >= remote.updated_at) continue;
      if (index !== -1) rows[table].splice(index, 1, ...(remote.deleted_at ? [] : [remote]));
      else if (!remote.deleted_at) rows[table].push(remote);
      else continue;
      forgetPending(table, remote.id);
      changed = true;
    }
    if (changed) {
      saveRows(table);
      write(KEYS.pending, pending);
    }
    if (cursor && cursor !== getCursor(table)) {
      sync.cursors[table] = cursor;
      write(KEYS.sync, sync);
    }
    return changed;
  }

  // Copies des lignes à envoyer
  const getPending = (table) => rows[table]
    .filter((row) => pending[table].includes(row.id))
    .map((row) => ({ ...row }));

  const countPending = () => Object.values(pending).reduce((total, ids) => total + ids.length, 0);

  // Envoi réussi : on vide la file, sauf si la ligne a encore changé entre-temps
  function markPushed(table, sentRows) {
    for (const sent of sentRows) {
      const index = rows[table].findIndex((row) => row.id === sent.id);
      if (index !== -1 && rows[table][index].updated_at !== sent.updated_at) continue;
      forgetPending(table, sent.id);
      if (index !== -1 && sent.deleted_at) rows[table].splice(index, 1);
    }
    saveRows(table);
    write(KEYS.pending, pending);
  }

  reload();

  return {
    reload,
    getTasks, getTask, getCategories, getCategory,
    addTask, updateTask, removeTask, toggleDone, rollOverTasks,
    updateCategory, getSettings, updateSettings,
    beginSync, getCursor, applyRemote, getPending, countPending, markPushed,
    // Prévient js/sync.js à chaque modification faite sur cet appareil
    setLocalChangeListener(listener) { onLocalChange = listener; },
  };
}

// Le stockage utilisé par toute l'appli
const store = createStore(localStorage);
export default store;
