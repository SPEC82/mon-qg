// Bilan du soir : les écrans (3 au maximum, un seul en mode léger).
//   1. Ce que tu as fait, et ce que tu peux encore cocher
//   2. Ce qui reste : tout passe à demain, sauf si tu en décides autrement
//   3. Les 3 priorités de demain, déjà choisies
// Rien n'est modifié avant « Terminer », sauf les tâches cochées. Quitter en route ne perd
// rien : les tâches non faites passeront à demain toutes seules.

import store from './store.js';
import * as review from './review.js';
import { header, taskList } from './views.js';
import { escapeHtml, showToast } from './ui.js';
import { toISODate, fromISODate, addDays, formatDayLabel } from './dates.js';

// Le bilan en cours, gardé en mémoire tant qu'il n'est pas terminé
let draft = null;
let container = null;

function newDraft(day) {
  return {
    day,
    step: 'done',
    startedAt: Date.now(),
    decisions: new Map(), // choix faits à l'écran 2, par tâche
    topIds: null,         // priorités choisies à l'écran 3 (null : choix automatique)
  };
}

// ---------- Contenu des écrans ----------

function metaLine(task) {
  const category = store.getCategory(task.category_id);
  const parts = [];
  if (task.due_time) parts.push(task.due_time);
  if (category) {
    parts.push(`<span class="dot" style="background:${escapeHtml(category.color)}"></span>${escapeHtml(category.name)}`);
  }
  const badge = task.priority === 'urgent' ? ' <span class="badge">urgent</span>' : '';
  return `<span class="task-meta">${parts.join(' · ')}${badge}</span>`;
}

// Écran 1 : d'abord ce qui est fait
function doneScreen({ done, remaining }) {
  const doneList = done.length
    ? taskList(done)
    : '<p class="hint">Rien de coché pour le moment. Ça arrive, demain est un autre jour.</p>';
  const more = remaining.length
    ? `<h2 class="section-title">Autre chose de fait ? Coche-le.</h2>${taskList(remaining)}`
    : '';
  return { title: done.length ? "Aujourd'hui, tu as fait…" : 'Ta journée', body: doneList + more };
}

// Une tâche simple à l'écran 2 : un bouton pour passer de « Demain » à « Inbox »
function remainingRow(task) {
  const toInbox = draft.decisions.get(task.id)?.choice === 'inbox';
  return `
    <li class="task" data-id="${escapeHtml(task.id)}">
      <div class="task-body task-text">
        <span class="task-title">${escapeHtml(task.title)}</span>${metaLine(task)}
      </div>
      <button class="pill" type="button" data-review="move" aria-pressed="${!toInbox}"
        aria-label="${toInbox ? 'Remettre à demain' : "Mettre dans l'Inbox, sans date"}">${toInbox ? 'Inbox' : 'Demain'}</button>
    </li>`;
}

const CHOICES = { keep: 'Garder', schedule: 'Planifier', drop: 'Abandonner' };
const CHOICE_RESULTS = {
  keep: 'Elle passe à demain.',
  schedule: 'Elle reviendra ce jour-là.',
  drop: 'Elle sera supprimée à la fin du bilan.',
};

// Une tâche reportée 3 fois ou plus : la question, une seule fois
function questionCard(task, nextDay) {
  const decision = draft.decisions.get(task.id);
  const buttons = Object.entries(CHOICES).map(([choice, label]) => `
    <button class="pill" type="button" data-review="choose" data-choice="${choice}"
      aria-pressed="${decision?.choice === choice}">${label}</button>`).join('');
  const dateField = decision?.choice === 'schedule'
    ? `<input type="date" data-review-date min="${nextDay}" value="${decision.date}" aria-label="Nouvelle date">`
    : '';
  return `
    <li class="card" data-id="${escapeHtml(task.id)}">
      <strong>${escapeHtml(task.title)}</strong>
      <p class="subtle question-text">Reportée ${task.postpone_count} fois : garder, planifier ou abandonner ?</p>
      <div class="choices">${buttons}</div>
      ${dateField}
      ${decision ? `<p class="subtle question-text">${CHOICE_RESULTS[decision.choice]}</p>` : ''}
    </li>`;
}

// Écran 2 : ce qui reste
function remainingScreen({ remaining, nextDay }) {
  const questions = remaining.filter(review.needsQuestion);
  const simple = remaining.filter((task) => !review.needsQuestion(task));
  const simpleList = simple.length
    ? `<p class="hint">Touche <strong>Demain</strong> pour envoyer une tâche dans l'Inbox, sans date.</p>
       <ul class="task-list">${simple.map(remainingRow).join('')}</ul>`
    : '';
  const questionList = questions.length
    ? `<h2 class="section-title">${questions.length > 1 ? 'À décider' : 'Une décision'}</h2>
       <ul class="settings-list">${questions.map((task) => questionCard(task, nextDay)).join('')}</ul>`
    : '';
  return { title: 'Le reste passe à demain', body: simpleList + questionList };
}

// Les priorités retenues : celles choisies, sinon les 3 premières de demain
function selectedTop({ tomorrow, inbox }) {
  if (!draft.topIds) {
    // Bilan refait le même soir : on repart de ce qui avait été choisi
    const already = review.isReviewDone(store.getSettings()) ? tomorrow.filter((task) => task.is_top3) : [];
    const chosen = already.length ? already : tomorrow;
    return new Set(chosen.slice(0, review.TOP_COUNT).map((task) => task.id));
  }
  const available = new Set([...tomorrow, ...inbox].map((task) => task.id));
  return new Set([...draft.topIds].filter((id) => available.has(id)));
}

function topRow(task, selected) {
  return `
    <li class="task" data-id="${escapeHtml(task.id)}">
      <button class="task-body task-pick" type="button" data-review="pick" aria-pressed="${selected}">
        <span class="star" aria-hidden="true">${selected ? '★' : '☆'}</span>
        <span class="task-text">
          <span class="task-title">${escapeHtml(task.title)}</span>${metaLine(task)}
        </span>
      </button>
    </li>`;
}

// Écran 3 : les priorités de demain
function topScreen(context) {
  const { tomorrow, inbox } = context;
  const selected = selectedTop(context);
  const rows = (tasks) => `<ul class="task-list">${tasks.map((task) => topRow(task, selected.has(task.id))).join('')}</ul>`;
  // Une tâche de l'Inbox déjà choisie remonte avec celles de demain
  const picked = inbox.filter((task) => selected.has(task.id));
  const others = inbox.filter((task) => !selected.has(task.id));
  const main = [...tomorrow, ...picked];
  const body = `
    <p class="hint">${main.length ? 'Déjà choisies pour toi. Touche une étoile pour changer.' : "Rien n'est prévu demain. Tu peux choisir une tâche ci-dessous."}</p>
    ${main.length ? rows(main) : ''}
    ${others.length ? `
      <details class="more" ${draft.inboxOpen ? 'open' : ''} data-review-inbox>
        <summary>Prendre une tâche dans l'Inbox (${others.length})</summary>
        ${rows(others)}
      </details>` : ''}`;
  return { title: main.length > review.TOP_COUNT ? 'Tes 3 priorités de demain' : 'Tes priorités de demain', body };
}

const SCREENS = { done: doneScreen, remaining: remainingScreen, top: topScreen };

// ---------- Affichage ----------

// Tout ce dont les écrans ont besoin, recalculé à chaque affichage
function getContext() {
  const days = review.reviewDays();
  if (draft?.day !== days.day) draft = newDraft(days.day);
  const tasks = store.getTasks();
  const context = {
    ...days,
    done: review.getDoneTasks(tasks, days.day),
    remaining: review.getRemainingTasks(tasks, days.day),
    tomorrow: review.getTomorrowTasks(tasks, draft.decisions, days),
    inbox: review.getInboxTasks(tasks),
  };
  // Les écrans vides sont sautés ; en mode léger, il n'y a que le premier
  context.steps = ['done'];
  if (!store.getSettings().light_mode) {
    if (context.remaining.length) context.steps.push('remaining');
    if (context.tomorrow.length || context.inbox.length) context.steps.push('top');
  }
  if (!context.steps.includes(draft.step)) draft.step = context.steps.at(-1);
  return context;
}

export function renderReview(target) {
  container = target;
  const context = getContext();
  const position = context.steps.indexOf(draft.step);
  const isLast = position === context.steps.length - 1;
  const { title, body } = SCREENS[draft.step](context);
  const progress = context.steps.length > 1 ? ` · ${position + 1} sur ${context.steps.length}` : '';

  container.innerHTML = `
    ${header(title, `Bilan du soir${progress}`)}
    ${body}
    <div class="review-actions">
      ${position > 0 ? '<button class="btn" type="button" data-review="back">Retour</button>' : ''}
      <button class="btn btn-primary" type="button" data-review="${isLast ? 'finish' : 'next'}">${isLast ? 'Terminer' : 'Continuer'}</button>
    </div>`;

  container.querySelector('[data-review-inbox]')?.addEventListener('toggle', (event) => {
    draft.inboxOpen = event.target.open;
  });
}

// ---------- Actions ----------

function goTo(step) {
  draft.step = step;
  renderReview(container);
  window.scrollTo(0, 0);
}

function finish(context) {
  const lightMode = store.getSettings().light_mode;
  const minutes = Math.round((Date.now() - draft.startedAt) / 60000);
  review.finishReview(store, {
    decisions: draft.decisions,
    topIds: lightMode ? new Set() : selectedTop(context),
  });
  draft = null;
  location.hash = '#aujourdhui';
  if (minutes > 30) showToast('Bilan terminé. Bonne soirée !'); // appli laissée ouverte : la durée ne veut rien dire
  else showToast(`Bilan terminé en ${minutes < 1 ? "moins d'une minute" : `${minutes} min`}. Bonne soirée !`);
}

const ACTIONS = {
  next: ({ steps }) => goTo(steps[steps.indexOf(draft.step) + 1]),
  back: ({ steps }) => goTo(steps[steps.indexOf(draft.step) - 1]),
  finish,
  move(context, id) {
    if (draft.decisions.has(id)) draft.decisions.delete(id);
    else draft.decisions.set(id, { choice: 'inbox' });
  },
  choose(context, id, button) {
    const { choice } = button.dataset;
    if (draft.decisions.get(id)?.choice === choice) draft.decisions.delete(id); // 2e appui : on annule
    else draft.decisions.set(id, { choice, date: toISODate(addDays(fromISODate(context.nextDay), 6)) });
  },
  pick(context, id) {
    const selected = selectedTop(context);
    if (selected.has(id)) selected.delete(id);
    else if (selected.size < review.TOP_COUNT) selected.add(id);
    else {
      showToast("Déjà 3 priorités : touche d'abord celle à retirer.");
      return;
    }
    draft.topIds = selected;
  },
};

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-review]');
  if (!button || !container?.contains(button)) return;
  const action = button.dataset.review;
  ACTIONS[action](getContext(), button.closest('[data-id]')?.dataset.id, button);
  if (['move', 'choose', 'pick'].includes(action)) renderReview(container);
});

// Nouvelle date pour une tâche à planifier
document.addEventListener('change', (event) => {
  if (!event.target.matches('[data-review-date]') || !event.target.value) return;
  const id = event.target.closest('[data-id]').dataset.id;
  const { nextDay } = review.reviewDays();
  const date = event.target.value > nextDay ? event.target.value : nextDay; // jamais dans le passé
  draft.decisions.set(id, { choice: 'schedule', date });
  showToast(`Planifiée : ${formatDayLabel(date)}`);
});
