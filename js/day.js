// La journée : quelles tâches montrer aujourd'hui, et dans quel ordre.
// Sert à la vue Aujourd'hui (js/views.js) et au widget de l'iPhone (fonction « widget »
// chez Supabase) : les deux montrent donc toujours les mêmes priorités.

import { PRIORITY_RANK } from './config.js';
import { reviewDays, TOP_COUNT } from './review.js';
import { dayOf, toISODate } from './dates.js';

// Une tâche faite reste visible (barrée) dans sa liste jusqu'au lendemain
export function isVisibleToday(task, today) {
  return task.status === 'todo' || dayOf(task.done_at) === today;
}

// ---------- Tri ----------

// Heure : les tâches avec heure d'abord, de la plus tôt à la plus tard
export function compareTime(a, b) {
  if (a.due_time === b.due_time) return 0;
  if (!a.due_time) return 1;
  if (!b.due_time) return -1;
  return a.due_time.localeCompare(b.due_time);
}

export function compareCreated(a, b) {
  return a.created_at.localeCompare(b.created_at);
}

// Aujourd'hui : priorités choisies au bilan, échéance la plus proche, urgence, heure
export function compareForToday(a, b) {
  return (Number(b.is_top3) - Number(a.is_top3))
    || (a.due_date ?? '').localeCompare(b.due_date ?? '')
    || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
    || compareTime(a, b)
    || compareCreated(a, b);
}

// Les tâches du jour, la plus importante en premier : les 3 premières sont les priorités
export function getTodayTasks(tasks, today) {
  return tasks
    .filter((task) => task.due_date && task.due_date <= today && isVisibleToday(task, today))
    .sort(compareForToday);
}

// ---------- Widget « Ma journée » ----------

// Ce que le widget affiche :
//   top    : les 3 priorités, faites ou non
//   timed  : les autres tâches qui ont une heure, à placer parmi les événements du jour
//   others : combien de tâches il reste à faire en plus des priorités
export function buildWidgetDay({ tasks, categories, now }) {
  const today = toISODate(now);
  // Même report automatique que dans l'appli : une tâche non faite passe au nouveau jour, à 4 h
  const { day } = reviewDays(now);
  const rolled = tasks.map((task) => (
    task.status === 'todo' && task.due_date && task.due_date < day ? { ...task, due_date: day } : task
  ));
  const list = getTodayTasks(rolled, today);
  const others = list.slice(TOP_COUNT).filter((task) => task.status === 'todo');
  const colorOf = (task) => categories.find((category) => category.id === task.category_id)?.color ?? null;
  const toItem = (task) => ({
    title: task.title, time: task.due_time, color: colorOf(task), done: task.status === 'done',
  });
  return {
    day: today,
    top: list.slice(0, TOP_COUNT).map(toItem),
    timed: others.filter((task) => task.due_time).sort(compareTime).map(toItem),
    others: others.length,
  };
}
