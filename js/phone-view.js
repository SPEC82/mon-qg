// Partie « Siri et widget » des réglages : créer, copier et désactiver les jetons de l'iPhone.
// Un jeton n'est affiché qu'une fois : il disparaît quand l'appli est fermée.

import { SUPABASE_URL } from './config.js';
import { getSyncStatus } from './sync.js';
import { revokeTokens } from './supabase.js';
import { createToken, getActiveTokens } from './tokens.js';
import { showToast } from './ui.js';

const CAPTURE_URL = `${SUPABASE_URL}/functions/v1/capture`;
const SCRIPT_FILE = './scriptable/ma-journee.js';
const TOKEN_PLACEHOLDER = 'COLLE_TON_JETON_ICI';

let active = null;                          // jetons qui marchent, null = pas encore demandé
let fresh = { siri: null, widget: null };   // ce qui vient d'être créé, prêt à copier

const LABELS = {
  siri: {
    title: 'Siri et boutons',
    text: 'Pour ajouter une tâche à la voix, ou depuis les boutons de l\'écran d\'accueil.',
    create: 'Créer le jeton',
    renew: 'Nouveau jeton',
    copy: 'Copier le jeton',
    ready: 'Copie le jeton maintenant : il ne sera plus affiché ensuite.',
    confirm: "Créer un nouveau jeton ? L'ancien ne marchera plus : il faudra coller le nouveau dans Raccourcis.",
    stop: 'Désactiver ? Siri et les boutons ne pourront plus rien ajouter.',
  },
  widget: {
    title: 'Widget « Ma journée »',
    text: 'Tes événements et tes 3 priorités sur l\'écran d\'accueil, avec l\'app Scriptable.',
    create: 'Préparer le script',
    renew: 'Nouveau script',
    copy: 'Copier le script',
    ready: 'Copie le script, puis colle-le dans Scriptable. Il contient ton jeton : garde-le pour toi.',
    confirm: "Préparer un nouveau script ? L'ancien ne marchera plus : il faudra coller le nouveau dans Scriptable.",
    stop: 'Désactiver ? Le widget ne pourra plus lire ta journée.',
  },
};

const formatDay = (timestamp) => new Date(timestamp).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

function cardHtml(label) {
  const text = LABELS[label];
  const since = active[label];
  return `
    <div class="card phone-card">
      <strong>${text.title}</strong>
      <p class="subtle account-status">${since ? `Activé le ${formatDay(since)}.` : text.text}</p>
      ${fresh[label] ? `
        <p class="setting-help">${text.ready}</p>
        <button class="btn btn-primary btn-wide" type="button" data-phone="copy" data-label="${label}">${text.copy}</button>` : ''}
      ${label === 'siri' && since ? '<button class="btn btn-wide" type="button" data-phone="address">Copier l\'adresse</button>' : ''}
      <div class="account-actions">
        <button class="btn${since ? ' btn-quiet' : ''}" type="button" data-phone="create" data-label="${label}">${since ? text.renew : text.create}</button>
        ${since ? `<button class="btn btn-quiet" type="button" data-phone="stop" data-label="${label}">Désactiver</button>` : ''}
      </div>
    </div>`;
}

function phoneHtml(signedIn) {
  if (!signedIn) return '<p class="hint">Connecte-toi d\'abord avec Google, en haut de cette page.</p>';
  if (!active) return '<p class="hint">Vérification…</p>';
  return cardHtml('siri') + cardHtml('widget');
}

// Remplit (ou met à jour) la zone #phone de l'écran Réglages, si elle est affichée
export function renderPhone() {
  const signedIn = Boolean(getSyncStatus().email);
  if (!signedIn) { // déconnecté : rien ne doit rester à l'écran
    active = null;
    fresh = { siri: null, widget: null };
  }
  const container = document.getElementById('phone');
  if (!container) return;
  const html = phoneHtml(signedIn);
  if (container.dataset.html !== html) {
    container.dataset.html = html;
    container.innerHTML = html;
  }
  if (signedIn && !active) loadActive();
}

let loading = false;

async function loadActive() {
  if (loading) return;
  loading = true;
  try {
    active = await getActiveTokens();
    renderPhone();
  } catch (error) {
    console.warn('Jetons', error); // pas de réseau : nouvel essai à la prochaine synchro
  } finally {
    loading = false;
  }
}

// Le script du widget, avec le jeton déjà rempli
async function prepareScript(token) {
  const response = await fetch(SCRIPT_FILE);
  if (!response.ok) throw new Error('Script introuvable');
  return (await response.text()).replace(TOKEN_PLACEHOLDER, token);
}

const ACTIONS = {
  async create(label) {
    if (active[label] && !confirm(LABELS[label].confirm)) return;
    // Le script d'abord : sans réseau, l'ancien jeton doit continuer à marcher
    if (label === 'widget') await prepareScript('');
    const token = await createToken(label);
    fresh[label] = label === 'widget' ? await prepareScript(token) : token;
    active = await getActiveTokens();
  },
  async copy(label) {
    await navigator.clipboard.writeText(fresh[label]);
    showToast('Copié');
  },
  async address() {
    await navigator.clipboard.writeText(CAPTURE_URL);
    showToast('Adresse copiée');
  },
  async stop(label) {
    if (!confirm(LABELS[label].stop)) return;
    await revokeTokens(label);
    fresh[label] = null;
    active = await getActiveTokens();
    showToast('Désactivé');
  },
};

document.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-phone]');
  if (!button) return;
  button.disabled = true;
  try {
    await ACTIONS[button.dataset.phone](button.dataset.label);
  } catch (error) {
    console.error('Siri et widget', error);
    showToast('Impossible pour le moment. Réessaie.');
  }
  button.disabled = false;
  renderPhone();
});
