// Écran Réglages : synchronisation, bilan du soir et mots-clés des catégories.

import store from './store.js';
import { renderAccount } from './account.js';
import { escapeHtml, showToast } from './ui.js';

export function renderSettings(container) {
  const categories = store.getCategories();
  const settings = store.getSettings();

  container.innerHTML = `
    <header class="view-header"><h1>Réglages</h1></header>

    <h2 class="section-title">Synchronisation</h2>
    <section id="account"></section>

    <h2 class="section-title">Bilan du soir</h2>
    <div class="card">
      <label class="setting-row">Heure du bilan
        <input type="time" name="review_time" value="${escapeHtml(settings.review_time)}">
      </label>
      <label class="setting-row">Mode léger
        <input type="checkbox" class="switch" name="light_mode"${settings.light_mode ? ' checked' : ''}>
      </label>
      <p class="subtle setting-help">Mode léger : un seul écran pour cocher ce qui est fait. Le reste passe à
        demain et les priorités sont choisies toutes seules.</p>
    </div>

    <h2 class="section-title">Catégories et mots-clés</h2>
    <p class="hint">Une tâche qui contient un de ces mots va dans la catégorie.
      Sépare les mots par des virgules. Sans mot reconnu, la tâche va dans Perso.</p>
    <ul class="settings-list">
      ${categories.map((category) => `
        <li class="card">
          <label class="category-name" for="keywords-${escapeHtml(category.id)}">
            <span class="dot" style="background:${escapeHtml(category.color)}"></span>${escapeHtml(category.name)}
          </label>
          <textarea id="keywords-${escapeHtml(category.id)}" data-category="${escapeHtml(category.id)}"
            rows="2" autocapitalize="none">${escapeHtml((category.keywords ?? []).join(', '))}</textarea>
        </li>`).join('')}
    </ul>
    <p class="hint">Astuce : écris <strong>#sport</strong> (ou #pro, #études, #perso) dans le champ rapide
      pour choisir la catégorie toi-même.</p>

    <p class="hint">Sur iPhone, ouvre toujours l'appli depuis son icône de l'écran d'accueil :
      Safari garde sa propre connexion, à part.</p>
    <p class="hint subtle">Mon QG · étape 3</p>`;

  renderAccount();

  container.querySelector('[name="review_time"]').addEventListener('change', (event) => {
    if (!event.target.value) return;
    store.updateSettings({ review_time: event.target.value });
    showToast(`Bilan à ${event.target.value.replace(':', ' h ')}`);
  });
  container.querySelector('[name="light_mode"]').addEventListener('change', (event) => {
    store.updateSettings({ light_mode: event.target.checked });
    showToast(event.target.checked ? 'Mode léger activé' : 'Mode léger désactivé');
  });

  // Enregistre les mots-clés quand on quitte la zone de texte
  container.querySelectorAll('textarea[data-category]').forEach((area) => {
    area.addEventListener('change', () => {
      const keywords = area.value.split(',').map((word) => word.trim()).filter(Boolean);
      store.saveCategoryKeywords(area.dataset.category, keywords);
      showToast('Mots-clés enregistrés');
    });
  });
}
