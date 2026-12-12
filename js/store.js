// Stockage des données sur cet appareil (localStorage du navigateur).
// À l'étape 2, ces données passeront dans Supabase pour être synchronisées
// entre l'iPhone et le PC. Les noms des champs sont déjà ceux de la future base.

import { DEFAULT_CATEGORIES, DEFAULT_CATEGORY_ID, DEFAULT_DURATION_MIN } from './config.js';
import { todayISO, daysBetween } from './dates.js';

const KEYS = {
  tasks: 'qg.tasks',
  categories: 'qg.categories',
};

function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    console.error(`Lecture impossible : ${key}`, error);
    return fallback;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Enregistrement impossible : ${key}`, error);
    alert("Impossible d'enregistrer sur cet appareil (mémoire pleine ou navigation privée).");
  }
}

// Données en mémoire, chargées au démarrage
const tasks = read(KEYS.tasks, []);
// Sans réglage enregistré, on part des catégories de config.js
const categories = read(KEYS.categories, null) ?? JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));

function saveTasks() {
  write(KEYS.tasks, tasks);
}

// Identifiant unique pour une nouvelle tâche
function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

// ---------- Lecture ----------

export function getTasks() {
  return tasks;
}

export function getTask(id) {
  return tasks.find((task) => task.id === id);
}

export function getCategories() {
  return categories;
}

export function getCategory(id) {
  return categories.find((category) => category.id === id);
}

// ---------- Modification des tâches ----------

// Crée une tâche. Seul le titre est obligatoire : tout le reste a une valeur par défaut.
export function addTask(fields) {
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
  };
  tasks.push(task);
  saveTasks();
  return task;
}

// Modifie certains champs d'une tâche
export function updateTask(id, changes) {
  const task = getTask(id);
  if (!task) return;
  Object.assign(task, changes, { updated_at: new Date().toISOString() });
  saveTasks();
}

export function removeTask(id) {
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) return;
  tasks.splice(index, 1);
  saveTasks();
}

// Coche ou décoche une tâche
export function toggleDone(id) {
  const task = getTask(id);
  if (!task) return;
  const done = task.status !== 'done';
  updateTask(id, {
    status: done ? 'done' : 'todo',
    done_at: done ? new Date().toISOString() : null,
  });
}

// Report automatique : les tâches non faites d'un jour passé glissent à aujourd'hui,
// sans message. On compte les jours de report (utile pour le bilan, à l'étape 3).
export function rollOverTasks(today = todayISO()) {
  let moved = 0;
  for (const task of tasks) {
    if (task.status === 'todo' && task.due_date && task.due_date < today) {
      task.postpone_count = (task.postpone_count ?? 0) + daysBetween(task.due_date, today);
      task.due_date = today;
      task.updated_at = new Date().toISOString();
      moved += 1;
    }
  }
  if (moved > 0) saveTasks();
  return moved;
}

// ---------- Catégories ----------

export function saveCategoryKeywords(categoryId, keywords) {
  const category = getCategory(categoryId);
  if (!category) return;
  category.keywords = keywords;
  write(KEYS.categories, categories);
}
