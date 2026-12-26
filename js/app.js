// Point de départ de l'appli : navigation entre les vues, champ rapide, changement de jour,
// et lancement de la synchronisation.

import store from './store.js';
import { parseQuickInput, summarize } from './parser.js';
import { renderList } from './views.js';
import { renderSettings } from './settings.js';
import { openEditor } from './editor.js';
import { renderAccount } from './account.js';
import { startSync } from './sync.js';
import { showToast } from './ui.js';
import { todayISO } from './dates.js';

// Les vues, repérées par la fin de l'adresse : …/mon-qg/#inbox
const VIEWS = ['aujourdhui', 'semaine', 'inbox', 'fait', 'reglages'];

const main = document.getElementById('view');
let renderedDay = todayISO();

function currentView() {
  const name = location.hash.slice(1);
  return VIEWS.includes(name) ? name : 'aujourdhui';
}

// Redessine la vue en cours et met en avant le bon onglet
function render() {
  const view = currentView();
  for (const link of document.querySelectorAll('.tabbar a')) {
    const active = link.dataset.view === view;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (view === 'reglages') renderSettings(main);
  else renderList(view, main);
}

// Nouveau jour (minuit passé, ou appli rouverte le lendemain) :
// les tâches non faites glissent à aujourd'hui, sans message.
function refreshIfNewDay() {
  const today = todayISO();
  if (today === renderedDay) return;
  renderedDay = today;
  store.rollOverTasks(today);
  render();
}

// ---------- Champ rapide ----------

const form = document.getElementById('capture-form');
const input = document.getElementById('capture-input');
const preview = document.getElementById('capture-preview');

function parseInput() {
  return parseQuickInput(input.value.trim(), { categories: store.getCategories() });
}

// Pendant la frappe : affiche ce qui a été compris
input.addEventListener('input', () => {
  if (!input.value.trim()) {
    preview.hidden = true;
    return;
  }
  preview.textContent = summarize(parseInput(), store.getCategories());
  preview.hidden = false;
});

// Validation (bouton + ou touche Entrée)
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!input.value.trim()) return;
  const parsed = parseInput();
  const task = store.addTask({ ...parsed, source: 'app' });
  const when = summarize(parsed, store.getCategories()).split(' · ')[0];
  input.value = '';
  preview.hidden = true;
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

store.rollOverTasks(renderedDay);
render();

// ---------- Synchronisation ----------

const syncHint = document.getElementById('sync-hint');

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
    syncHint.hidden = status.name !== 'signed-out';
    renderAccount();
    announceSignIn(status);
  },
  // Des données sont arrivées d'un autre appareil
  onDataChange() {
    store.rollOverTasks();
    // Ne pas effacer un texte en cours de frappe dans les réglages
    if (!main.contains(document.activeElement) || document.activeElement.tagName !== 'TEXTAREA') render();
  },
});

// ---------- Suivi de l'appli ----------

window.addEventListener('hashchange', render);
// Retour sur l'appli (iPhone : appli rouverte depuis l'écran d'accueil)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') refreshIfNewDay();
});
// Appli laissée ouverte sur le PC : vérifie chaque minute si on a changé de jour
setInterval(refreshIfNewDay, 60 * 1000);

// Demande au navigateur de ne pas effacer les données de l'appli
navigator.storage?.persist?.().catch(() => {});

// Copie de l'appli sur l'appareil, pour qu'elle s'ouvre même sans réseau
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js')
    .catch((error) => console.warn('Mode hors connexion indisponible', error));
}
