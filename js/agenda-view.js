// Partie « Google Agenda » des réglages : relier l'agenda, voir l'état, choisir le rappel.

import store from './store.js';
import { getAgenda } from './agenda.js';
import { getSyncStatus, linkAgenda } from './sync.js';
import { plural, showToast } from './ui.js';

const REMINDER_CHOICES = [5, 10, 15, 30, 60, 120];

const reminderLabel = (minutes) => (minutes < 60 ? `${minutes} min avant` : `${minutes / 60} h avant`);

function describe({ failed, waiting }) {
  if (waiting) return `${plural(waiting, 'élément')} à synchroniser : l'appli réessaie toute seule.`;
  if (failed) return "Google ne répond pas pour le moment : l'appli réessaie toute seule.";
  return 'Relié. Tes tâches datées sont dans tes agendas « QG · … ».';
}

function linkHtml(text, label) {
  return `
    <p class="hint">${text}</p>
    <button class="btn btn-primary btn-wide" type="button" data-agenda="link">${label}</button>`;
}

function agendaHtml(agenda, signedIn) {
  if (!signedIn) return '<p class="hint">Connecte-toi d\'abord avec Google, juste au-dessus.</p>';
  if (agenda.connected === null) {
    return `<p class="hint">${agenda.failed ? 'Google Agenda ne répond pas pour le moment.' : 'Vérification…'}</p>`;
  }
  if (agenda.expired) {
    return linkHtml("Google n'autorise plus l'accès. Tes tâches sont gardées ici.", 'Relier à nouveau');
  }
  if (!agenda.connected) {
    return linkHtml(agenda.missingPermission
      ? "Il manque la permission de l'agenda. Recommence, et coche toutes les cases sur la page de Google."
      : "Tes tâches datées iront dans Google Agenda, avec un rappel. L'appli crée ses propres agendas ; "
        + 'dans les autres, elle voit seulement les créneaux occupés.', 'Relier Google Agenda');
  }
  const current = store.getSettings().reminder_minutes;
  const choices = [...new Set([...REMINDER_CHOICES, current])].sort((a, b) => a - b);
  return `
    <div class="card">
      <p class="subtle agenda-status">${describe(agenda)}</p>
      <label class="setting-row">Rappel d'une tâche
        <select name="reminder_minutes">
          ${choices.map((minutes) => `<option value="${minutes}"${minutes === current ? ' selected' : ''}>${reminderLabel(minutes)}</option>`).join('')}
        </select>
      </label>
      <p class="subtle setting-help">Tâche sans heure : rappel la veille à 20 h.</p>
    </div>`;
}

// Remplit (ou met à jour) la zone #agenda de l'écran Réglages, si elle est affichée
export function renderAgenda() {
  const container = document.getElementById('agenda');
  if (!container || container.contains(document.activeElement)) return;
  const html = agendaHtml(getAgenda(), Boolean(getSyncStatus().email));
  if (container.dataset.html === html) return;
  container.dataset.html = html;
  container.innerHTML = html;
}

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-agenda="link"]');
  if (!button) return;
  button.disabled = true;
  try {
    await linkAgenda();
  } catch (error) {
    console.error('Google Agenda', error);
    showToast('Impossible pour le moment. Vérifie ta connexion internet.');
    button.disabled = false;
  }
});

document.addEventListener('change', (event) => {
  if (!event.target.matches('#agenda [name="reminder_minutes"]')) return;
  const minutes = Number(event.target.value);
  store.updateSettings({ reminder_minutes: minutes });
  showToast(`Rappel ${reminderLabel(minutes)}`);
});
