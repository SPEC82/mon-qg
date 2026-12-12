// Écran Réglages : mots-clés des catégories, et où sont tes données.

import * as store from './store.js';
import { escapeHtml, showToast } from './ui.js';

export function renderSettings(container) {
  const categories = store.getCategories();

  container.innerHTML = `
    <header class="view-header"><h1>Réglages</h1></header>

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

    <h2 class="section-title">Tes données</h2>
    <p class="hint">Pour l'instant, tes tâches sont enregistrées uniquement sur cet appareil.
      La synchronisation entre l'iPhone et le PC arrive à l'étape 2.</p>
    <p class="hint">Sur iPhone, ouvre toujours l'appli depuis son icône de l'écran d'accueil :
      Safari garde ses propres données, à part.</p>
    <p class="hint subtle">Mon QG · étape 1</p>`;

  // Enregistre les mots-clés quand on quitte la zone de texte
  container.querySelectorAll('textarea[data-category]').forEach((area) => {
    area.addEventListener('change', () => {
      const keywords = area.value.split(',').map((word) => word.trim()).filter(Boolean);
      store.saveCategoryKeywords(area.dataset.category, keywords);
      showToast('Mots-clés enregistrés');
    });
  });
}
