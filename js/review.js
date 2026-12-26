// Bilan du soir : les règles, sans affichage (les écrans sont dans js/review-view.js).
// Rien n'est jamais présenté comme un retard : ce qui n'est pas fait passe à demain.

import { PRIORITY_RANK } from './config.js';
import { toISODate, addDays, currentTime, dayOf } from './dates.js';

// Après ce nombre de reports, le bilan demande : garder, planifier ou abandonner ?
export const POSTPONE_LIMIT = 3;

// Nombre de priorités pour demain
export const TOP_COUNT = 3;

// La journée finit à 4 h du matin : un bilan fait à 0 h 30 compte pour la veille
const NIGHT_END_HOUR = 4;
const NIGHT_END = '04:00';

// Le jour dont on fait le bilan, et le lendemain
export function reviewDays(now = new Date()) {
  const offset = now.getHours() < NIGHT_END_HOUR ? -1 : 0;
  return { day: toISODate(addDays(now, offset)), nextDay: toISODate(addDays(now, offset + 1)) };
}

export function isReviewDone(settings, now = new Date()) {
  return (settings.last_review_day ?? '') >= reviewDays(now).day;
}

// Pour comparer deux heures d'une même journée : 00:30 vient après 23:00
const eveningOrder = (time) => (time < NIGHT_END ? `nuit ${time}` : `jour ${time}`);

// Est-ce l'heure de proposer le bilan ? (à partir de l'heure réglée, jusqu'à 4 h du matin)
export function isReviewTime(settings, now = new Date()) {
  return !isReviewDone(settings, now)
    && eveningOrder(currentTime(now)) >= eveningOrder(settings.review_time);
}

// Peut-on déjà le faire en avance ? Pas le matin : tout passerait à demain
export function isReviewPossible(settings, now = new Date()) {
  return !isReviewDone(settings, now) && now.getHours() >= 12;
}

// ---------- Ce qu'on affiche ----------

export function getDoneTasks(tasks, day) {
  return tasks
    .filter((task) => task.status === 'done' && dayOf(task.done_at) >= day)
    .sort((a, b) => a.done_at.localeCompare(b.done_at));
}

export function getRemainingTasks(tasks, day) {
  return tasks
    .filter((task) => task.status === 'todo' && task.due_date && task.due_date <= day)
    .sort(compareImportance);
}

export function needsQuestion(task) {
  return (task.postpone_count ?? 0) >= POSTPONE_LIMIT;
}

// Du plus important au moins important : urgence, puis nombre de reports, puis heure
function compareImportance(a, b) {
  return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
    || (b.postpone_count ?? 0) - (a.postpone_count ?? 0)
    || (a.due_time ?? '99').localeCompare(b.due_time ?? '99')
    || a.created_at.localeCompare(b.created_at);
}

// ---------- Décisions ----------

// Ce que devient une tâche non faite, selon le choix fait au bilan.
// decision : { choice: 'tomorrow' | 'inbox' | 'keep' | 'schedule' | 'drop', date }
// Sans choix : demain. Renvoie les champs à modifier, ou null pour une tâche abandonnée.
export function applyDecision(task, decision, nextDay) {
  switch (decision?.choice) {
    case 'inbox': return { due_date: null, due_time: null, postpone_count: 0 };
    case 'keep': return { due_date: nextDay, postpone_count: 0 }; // la question reviendra après 3 autres reports
    case 'schedule': return { due_date: decision.date || nextDay, postpone_count: 0 };
    case 'drop': return null;
    default: return { due_date: nextDay, postpone_count: (task.postpone_count ?? 0) + 1 };
  }
}

// Les tâches prévues demain, une fois les décisions prises, de la plus importante à la moins importante
export function getTomorrowTasks(tasks, decisions, { day, nextDay }) {
  const remaining = new Set(getRemainingTasks(tasks, day).map((task) => task.id));
  return tasks
    .filter((task) => task.status === 'todo')
    .filter((task) => {
      const after = remaining.has(task.id) ? applyDecision(task, decisions.get(task.id), nextDay) : task;
      return after?.due_date === nextDay;
    })
    .sort(compareImportance);
}

export function getInboxTasks(tasks) {
  return tasks.filter((task) => task.status === 'todo' && !task.due_date).sort(compareImportance);
}

// Enregistre le bilan. topIds : les priorités choisies pour demain
// (vide en mode léger : la vue Aujourd'hui les choisit alors toute seule).
export function finishReview(store, { decisions = new Map(), topIds = new Set(), now = new Date() } = {}) {
  const { day, nextDay } = reviewDays(now);
  for (const task of getRemainingTasks(store.getTasks(), day)) {
    const changes = applyDecision(task, decisions.get(task.id), nextDay);
    if (changes) store.updateTask(task.id, changes);
    else store.removeTask(task.id);
  }
  for (const task of store.getTasks()) {
    if (task.status !== 'todo') continue;
    const isTop = topIds.has(task.id);
    const changes = {};
    if (Boolean(task.is_top3) !== isTop) changes.is_top3 = isTop;
    if (isTop && !task.due_date) changes.due_date = nextDay; // prise dans l'Inbox
    if (Object.keys(changes).length > 0) store.updateTask(task.id, changes);
  }
  store.updateSettings({ last_review_day: day });
}
