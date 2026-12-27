// Point de départ de l'appli : navigation entre les vues, champ rapide, changement de jour,
// et lancement de la synchronisation.

import store from './store.js';
import { parseQuickInput, summarize } from './parser.js';
import { renderList } from './views.js';
import { renderSettings } from './settings.js';
import { openEditor } from './editor.js';
import { renderReview } from './review-view.js';
import { isReviewTime, reviewDays } from './review.js';
import { renderAccount } from './account.js';
import { startSync, syncNow } from './sync.js';
import { getAgenda, addAppointment, findConflict } from './agenda.js';
import { renderAgenda } from './agenda-view.js';
import { renderPhone } from './phone-view.js';
import { showToast } from './ui.js';
import { todayISO } from './dates.js';

// Les vues, repérées par la fin de l'adresse : …/mon-qg/#inbox
// (#bilan n'a pas d'onglet : on y va depuis Aujourd'hui, ou par un lien direct)
const VIEWS = ['aujourdhui', 'semaine', 'inbox', 'fait', 'reglages', 'bilan'];

const main = document.getElementById('view');
let renderedDay = todayISO();
let rolledDay = reviewDays().day;
let reviewWasDue = isReviewTime(store.getSettings());

function currentView() {
  const name = location.hash.slice(1);
  return VIEWS.includes(name) ? name : 'aujourdhui';
}

// Redessine la vue en cours et met en avant le bon onglet
function render() {
  const view = currentView();
  for (const link of document.querySelectorAll('.tabbar a')) {
    const active = link.dataset.view === (view === 'bilan' ? 'aujourdhui' : view);
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (view === 'reglages') renderSettings(main);
  else if (view === 'bilan') renderReview(main);
  else renderList(view, main);
}

// Nouveau jour (minuit passé, ou appli rouverte le lendemain) : la vue change de date.
// Les tâches non faites glissent au nouveau jour, sans message. Le calcul attend 4 h du
// matin, pour qu'un bilan fait après minuit voie encore toute la journée.
// Heure du bilan atteinte : la vue Aujourd'hui le propose.
function rollOver() {
  rolledDay = reviewDays().day;
  store.rollOverTasks(rolledDay);
}

function refreshWithClock() {
  const today = todayISO();
  const reviewIsDue = isReviewTime(store.getSettings());
  const newDay = today !== renderedDay || reviewDays().day !== rolledDay;
  if (!newDay && reviewIsDue === reviewWasDue) return;
  renderedDay = today;
  reviewWasDue = reviewIsDue;
  if (newDay) rollOver();
  if (newDay || currentView() === 'aujourdhui') render();
}

// ---------- Champ rapide ----------

const form = document.getElementById('capture-form');
const input = document.getElementById('capture-input');
const details = document.getElementById('capture-details');
const preview = document.getElementById('capture-preview');
const eventButton = document.getElementById('capture-event');
let isAppointment = false; // bouton « Événement » : un rendez-vous, pas une tâche

function parseInput() {
  return parseQuickInput(input.value.trim(), { categories: store.getCategories() });
}

// Résumé d'un rendez-vous : « Vendredi 18:00 · Pro » (sans priorité)
const summarizeAppointment = (parsed) => summarize(parsed, store.getCategories()).split(' · ').slice(0, -1).join(' · ');

// Pendant la frappe : affiche ce qui a été compris, et si le créneau est déjà pris
function updatePreview() {
  const isEmpty = !input.value.trim();
  if (isEmpty) isAppointment = false;
  details.hidden = isEmpty;
  eventButton.hidden = !getAgenda().connected;
  eventButton.setAttribute('aria-pressed', isAppointment);
  if (isEmpty) return;
  const parsed = parseInput();
  const conflict = findConflict(parsed, store.getTasks());
  const summary = isAppointment ? summarizeAppointment(parsed) : summarize(parsed, store.getCategories());
  preview.textContent = summary + (conflict ? ` · déjà pris : ${conflict}` : '');
}

input.addEventListener('input', updatePreview);
eventButton.addEventListener('click', () => {
  isAppointment = !isAppointment;
  updatePreview();
  input.focus();
});

function clearCapture() {
  input.value = '';
  updatePreview();
}

// Un rendez-vous part directement dans Google Agenda
function submitAppointment(parsed) {
  if (!parsed.due_date) {
    showToast('Pour un événement, ajoute une date : « demain 14h ».');
    return;
  }
  addAppointment({
    title: parsed.title, date: parsed.due_date, time: parsed.due_time, category_id: parsed.category_id,
  });
  showToast(`Dans Google Agenda : ${parsed.title} · ${summarizeAppointment(parsed).split(' · ')[0]}`);
  clearCapture();
  syncNow();
}

// Validation (bouton + ou touche Entrée)
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!input.value.trim()) return;
  const parsed = parseInput();
  if (isAppointment) {
    submitAppointment(parsed);
    return;
  }
  const task = store.addTask({ ...parsed, source: 'app' });
  const when = summarize(parsed, store.getCategories()).split(' · ')[0];
  clearCapture();
  showToast(`Ajouté : ${task.title} · ${when}`);
  render();
});

// ---------- Actions sur les tâches (cocher, modifier) ----------

main.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  const id = button?.closest('[data-id]')?.dataset.id;
  if (!id) return;
  if (button.dataset.action === 'toggle') {
    store.toggleDone(id);
    render();
  } else if (button.dataset.action === 'edit') {
    openEditor(id, render);
  }
});

// ---------- Démarrage ----------

rollOver();
render();

// ---------- Synchronisation ----------

const syncHint = document.getElementById('sync-hint');
let signedOut = false;

// La ligne discrète sous le champ rapide : seulement s'il y a quelque chose à faire
function updateHint() {
  const { expired } = getAgenda();
  syncHint.hidden = !signedOut && !expired;
  syncHint.textContent = signedOut
    ? 'Tâches sur cet appareil seulement · Se connecter'
    : "Google Agenda n'est plus relié · Réparer";
}

// Retour de la page de connexion Google : l'adresse contient « code » (réussi) ou « error »
const returnParams = new URLSearchParams(location.search);
let returningFromGoogle = returnParams.has('code') || returnParams.has('error');

function announceSignIn(status) {
  if (!returningFromGoogle || !['ok', 'signed-out'].includes(status.name)) return;
  returningFromGoogle = false;
  history.replaceState(null, '', location.pathname + location.hash); // nettoie l'adresse
  showToast(status.name === 'ok' ? 'Connecté : tes tâches sont synchronisées' : "La connexion n'a pas abouti. Réessaie.");
}

startSync({
  onStatusChange(status) {
    signedOut = status.name === 'signed-out';
    updateHint();
    renderAccount();
    renderAgenda();
    renderPhone();
    announceSignIn(status);
  },
  // Des données sont arrivées d'un autre appareil
  onDataChange() {
    rollOver();
    // Ne pas effacer un texte ou une date en cours de saisie
    const typing = main.contains(document.activeElement)
      && document.activeElement.matches('textarea, select, input:not([type="checkbox"])');
    if (!typing) render();
  },
  // Google Agenda a répondu
  onAgendaChange(result) {
    updateHint();
    renderAgenda();
    if (result === 'linked') showToast('Google Agenda est relié');
    if (result === 'refused') showToast("Il manque la permission de l'agenda");
  },
});

// ---------- Suivi de l'appli ----------

window.addEventListener('hashchange', render);
// Retour sur l'appli (iPhone : appli rouverte depuis l'écran d'accueil)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshWithClock();
});
// Appli laissée ouverte sur le PC : regarde l'heure chaque minute
setInterval(refreshWithClock, 60 * 1000);

// Demande au navigateur de ne pas effacer les données de l'appli
navigator.storage?.persist?.().catch(() => {});

// Copie de l'appli sur l'appareil, pour qu'elle s'ouvre même sans réseau
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .catch((error) => console.warn('Mode hors connexion indisponible', error));
}
