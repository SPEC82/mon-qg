// Partie « Synchronisation » des réglages : se connecter, voir l'état, se déconnecter.

import store from './store.js';
import { checkNow } from './agenda.js';
import { getSyncStatus, syncNow, signIn, signOut } from './sync.js';
import { escapeHtml, plural, showToast } from './ui.js';

// Une phrase simple qui dit où en est la synchro
function describeStatus({ name, lastSync }) {
  const waiting = store.countPending();
  if (name === 'offline') {
    return waiting
      ? `Hors connexion : ${plural(waiting, 'modification')} en attente, l'envoi se fera tout seul.`
      : "Hors connexion : tout reste enregistré ici.";
  }
  if (name === 'error') return "Supabase a refusé l'échange. Rien n'est perdu : tout reste enregistré ici.";
  if (waiting) return `${plural(waiting, 'modification')} en cours d'envoi…`;
  if (!lastSync) return 'Synchronisation en cours…';
  const time = lastSync.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `À jour. Dernière synchronisation à ${time}.`;
}

function accountHtml(status) {
  if (status.name === 'starting') return '<p class="hint">Vérification de la connexion…</p>';
  if (!status.email && status.name !== 'signed-out') return `<p class="hint">${describeStatus(status)}</p>`;
  if (!status.email) {
    return `
      <p class="hint">Connecte-toi pour retrouver les mêmes tâches sur ton iPhone et ton PC.
        Les tâches déjà saisies sur cet appareil sont gardées et envoyées dans ton compte.</p>
      <button class="btn btn-primary btn-wide" type="button" data-account="sign-in">Se connecter avec Google</button>`;
  }
  return `
    <div class="card">
      <strong>${escapeHtml(status.email)}</strong>
      <p class="subtle account-status">${escapeHtml(describeStatus(status))}</p>
      <div class="account-actions">
        <button class="btn" type="button" data-account="sync">Synchroniser</button>
        <button class="btn btn-quiet" type="button" data-account="sign-out">Se déconnecter</button>
      </div>
    </div>`;
}

// Remplit (ou met à jour) la zone #account de l'écran Réglages, si elle est affichée
export function renderAccount() {
  const container = document.getElementById('account');
  if (!container) return;
  const html = accountHtml(getSyncStatus());
  if (container.dataset.html === html) return; // rien de nouveau : on ne touche à rien
  container.dataset.html = html;
  container.innerHTML = html;
}

const ACTIONS = {
  'sign-in': signIn,
  'sign-out': async () => {
    if (!confirm('Te déconnecter ? Tes tâches restent sur cet appareil.')) return;
    await signOut();
  },
  sync: () => {
    checkNow();
    return syncNow();
  },
};

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-account]');
  if (!button) return;
  button.disabled = true;
  try {
    await ACTIONS[button.dataset.account]();
  } catch (error) {
    console.error('Action impossible', error);
    showToast('Impossible pour le moment. Vérifie ta connexion internet.');
  }
  button.disabled = false;
});
