// Les listes de tâches : Aujourd'hui, 7 jours, Inbox et Fait.
// Chaque fonction render… remplit la zone principale de la page.

import store from './store.js';
import { PRIORITY_RANK } from './config.js';
import { isReviewTime, isReviewPossible, isReviewDone, reviewDays } from './review.js';
import { escapeHtml, plural } from './ui.js';
import {
  todayISO, toISODate, fromISODate, addDays, daysBetween, dayOf,
  formatDayLabel, formatLongDate, formatDayMonth,
} from './dates.js';

// Ce qui doit rester ouvert d'un affichage à l'autre (sections repliables)
const openSections = new Set();

const CHECK_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8"/></svg>';

// Jour (AAAA-MM-JJ) où la tâche a été faite, en heure locale
function doneDay(task) {
  return dayOf(task.done_at);
}

// Une tâche faite reste visible (barrée) dans sa liste jusqu'au lendemain
function isVisibleToday(task, today) {
  return task.status === 'todo' || doneDay(task) === today;
}

// ---------- Tri ----------

// Heure : les tâches avec heure d'abord, de la plus tôt à la plus tard
function compareTime(a, b) {
  if (a.due_time === b.due_time) return 0;
  if (!a.due_time) return 1;
  if (!b.due_time) return -1;
  return a.due_time.localeCompare(b.due_time);
}

function compareCreated(a, b) {
  return a.created_at.localeCompare(b.created_at);
}

// Aujourd'hui : priorités choisies au bilan, échéance la plus proche, urgence, heure
function compareForToday(a, b) {
  return (Number(b.is_top3) - Number(a.is_top3))
    || (a.due_date ?? '').localeCompare(b.due_date ?? '')
    || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
    || compareTime(a, b)
    || compareCreated(a, b);
}

// Dans une journée de la vue 7 jours : heure, puis urgence
function compareInDay(a, b) {
  return compareTime(a, b) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || compareCreated(a, b);
}

// ---------- Morceaux de page ----------

// Une ligne de tâche : coche à gauche, titre et détails à droite
function taskItem(task, { showDate = false, today = todayISO() } = {}) {
  const done = task.status === 'done';
  const category = store.getCategory(task.category_id);
  const meta = [];
  if (showDate && task.due_date) meta.push(escapeHtml(formatDayLabel(task.due_date, today)));
  if (task.due_time) meta.push(task.due_time);
  if (category) {
    meta.push(`<span class="dot" style="background:${escapeHtml(category.color)}"></span>${escapeHtml(category.name)}`);
  }
  const badge = task.priority === 'urgent' ? ' <span class="badge">urgent</span>' : '';
  return `
    <li class="task${done ? ' is-done' : ''}" data-id="${escapeHtml(task.id)}">
      <button class="check" type="button" data-action="toggle" aria-pressed="${done}"
        aria-label="${done ? 'Remettre à faire' : 'Marquer comme faite'}">${CHECK_ICON}</button>
      <button class="task-body" type="button" data-action="edit">
        <span class="task-title">${escapeHtml(task.title)}</span>
        <span class="task-meta">${meta.join(' · ')}${badge}</span>
      </button>
    </li>`;
}

export function taskList(list, options) {
  return `<ul class="task-list">${list.map((task) => taskItem(task, options)).join('')}</ul>`;
}

// Section repliée par défaut (« + 4 autres tâches »)
function foldable(key, summary, content) {
  return `
    <details class="more" data-section="${key}"${openSections.has(key) ? ' open' : ''}>
      <summary>${summary}</summary>
      ${content}
    </details>`;
}

function emptyState(title, text) {
  return `<div class="empty"><strong>${title}</strong>${text}</div>`;
}

export function header(title, subtitle = '') {
  return `
    <header class="view-header">
      <h1>${title}</h1>
      ${subtitle ? `<p class="subtle">${subtitle}</p>` : ''}
    </header>`;
}

// Retient quelles sections repliables sont ouvertes
function watchFoldables(container) {
  container.querySelectorAll('details[data-section]').forEach((details) => {
    details.addEventListener('toggle', () => {
      if (details.open) openSections.add(details.dataset.section);
      else openSections.delete(details.dataset.section);
    });
  });
}

// ---------- Vues ----------

// Le bilan du soir, dans la vue Aujourd'hui : bien visible à l'heure réglée, discret avant
function reviewLink(settings) {
  if (isReviewTime(settings)) {
    return `
      <a class="review-card" href="#bilan">
        <strong>Bilan du soir</strong>
        <span>${settings.light_mode ? '1 écran' : '3 écrans au maximum'} · Commencer</span>
      </a>`;
  }
  return isReviewPossible(settings) ? '<a class="quiet-link" href="#bilan">Faire mon bilan maintenant</a>' : '';
}

// Une fois le bilan fait : les priorités de demain
function tomorrowSection(all) {
  const { nextDay } = reviewDays();
  const top = all
    .filter((task) => task.status === 'todo' && task.is_top3 && task.due_date === nextDay)
    .sort(compareForToday);
  return top.length ? `<h2 class="section-title">Demain en priorité</h2>${taskList(top)}` : '';
}

// Aujourd'hui : 3 priorités en haut, le reste replié
function renderToday(container) {
  const today = todayISO();
  const all = store.getTasks();
  const tasks = all
    .filter((task) => task.due_date && task.due_date <= today && isVisibleToday(task, today))
    .sort(compareForToday);
  const top = tasks.slice(0, 3);
  const others = tasks.slice(3);
  const doneToday = all.filter((task) => task.status === 'done' && doneDay(task) === today).length;

  const settings = store.getSettings();
  const reviewed = isReviewDone(settings) && reviewDays().day === today;

  let body;
  if (tasks.length === 0 && reviewed) {
    body = '<p class="hint">Bilan fait. Bonne soirée !</p>';
  } else if (tasks.length === 0) {
    body = emptyState("Rien de prévu aujourd'hui.", 'Ajoute une tâche avec le champ du haut.');
  } else {
    body = `
      <h2 class="section-title">${top.length === 3 ? 'Mes 3 priorités' : 'Mes priorités'}</h2>
      ${taskList(top, { today })}
      ${others.length ? foldable('today-others', `+ ${others.length} ${others.length > 1 ? 'autres tâches' : 'autre tâche'}`, taskList(others, { today })) : ''}`;
  }

  const doneLine = doneToday
    ? `<p class="done-count">✓ ${plural(doneToday, 'tâche')} ${doneToday > 1 ? 'faites' : 'faite'} aujourd'hui</p>`
    : '';

  const link = reviewLink(settings);
  const reviewFirst = isReviewTime(settings);
  container.innerHTML = header("Aujourd'hui", formatLongDate(today))
    + (reviewFirst ? link : '') + body + doneLine
    + (reviewed ? tomorrowSection(all) : '') + (reviewFirst ? '' : link);
}

// 7 jours : de demain à dans 7 jours, jour par jour. Ce qui est plus loin est replié.
function renderWeek(container) {
  const today = todayISO();
  const end = toISODate(addDays(fromISODate(today), 7));
  const all = store.getTasks();
  const upcoming = all.filter((task) => task.due_date && task.due_date > today && task.due_date <= end);
  const later = all
    .filter((task) => task.status === 'todo' && task.due_date && task.due_date > end)
    .sort((a, b) => a.due_date.localeCompare(b.due_date) || compareInDay(a, b));

  // Regroupe les tâches par jour
  const days = [...new Set(upcoming.map((task) => task.due_date))].sort();
  const daySections = days.map((day) => {
    const tasksOfDay = upcoming.filter((task) => task.due_date === day).sort(compareInDay);
    const label = formatDayLabel(day, today);
    // « Mardi 15 déc. » ; au-delà de 6 jours, le libellé contient déjà la date
    const date = daysBetween(today, day) < 7 ? `<span class="subtle">${formatDayMonth(day)}</span>` : '';
    return `<h2 class="day-title">${label} ${date}</h2>${taskList(tasksOfDay, { today })}`;
  }).join('');

  const body = days.length ? daySections : emptyState('Rien de prévu pour les 7 prochains jours.', '');
  const laterSection = later.length
    ? foldable('week-later', `Plus tard (${later.length})`, taskList(later, { today, showDate: true }))
    : '';

  container.innerHTML = header('7 prochains jours') + body + laterSection;
}

// Inbox : les tâches sans date
function renderInbox(container) {
  const today = todayISO();
  const tasks = store.getTasks()
    .filter((task) => !task.due_date && isVisibleToday(task, today))
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || compareCreated(a, b));

  const body = tasks.length
    ? `<p class="hint">Les tâches sans date arrivent ici. Touche une tâche pour lui donner une date.</p>${taskList(tasks, { today })}`
    : emptyState('Inbox vide.', 'Les tâches sans date arriveront ici.');

  container.innerHTML = header('Inbox') + body;
}

// Fait : les 30 derniers jours, du plus récent au plus ancien
function renderDone(container) {
  const today = todayISO();
  const since = toISODate(addDays(fromISODate(today), -30));
  const tasks = store.getTasks()
    .filter((task) => task.status === 'done' && doneDay(task) >= since)
    .sort((a, b) => b.done_at.localeCompare(a.done_at));

  const days = [...new Set(tasks.map(doneDay))];
  const body = days.length
    ? days.map((day) => `
        <h2 class="day-title">${formatDayLabel(day, today)}</h2>
        ${taskList(tasks.filter((task) => doneDay(task) === day), { today })}`).join('')
    : emptyState('Rien pour le moment.', 'Les tâches cochées apparaîtront ici.');

  const subtitle = tasks.length ? `${plural(tasks.length, 'tâche')} ${tasks.length > 1 ? 'faites' : 'faite'} en 30 jours` : '';
  container.innerHTML = header('Fait', subtitle) + body;
}

const RENDERERS = {
  aujourdhui: renderToday,
  semaine: renderWeek,
  inbox: renderInbox,
  fait: renderDone,
};

// Affiche la vue demandée dans le conteneur
export function renderList(view, container) {
  (RENDERERS[view] ?? renderToday)(container);
  watchFoldables(container);
}
