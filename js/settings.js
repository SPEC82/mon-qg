// Écran Réglages : synchronisation, Google Agenda, bilan du soir, Siri et widget, catégories.

import store from './store.js';
import { renderAccount } from './account.js';
import { renderAgenda } from './agenda-view.js';
import { renderPhone } from './phone-view.js';
import { escapeHtml, showToast } from './ui.js';

export function renderSettings(container) {
  const categories = store.getCategories();
  const settings = store.getSettings();

  container.innerHTML = `
    <header class="view-header"><h1>Réglages</h1></header>

    <h2 class="section-title">Synchronisation</h2>
    <section id="account"></section>

    <h2 class="section-title">Google Agenda</h2>
    <section id="agenda"></section>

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

    <h2 class="section-title">Siri et widget</h2>
    <section id="phone"></section>

    <h2 class="section-title">Catégories</h2>
    <p class="hint">Touche la couleur ou le nom pour les changer. En dessous, les mots-clés : une tâche qui contient un de ces mots va dans la catégorie.
      La couleur choisie ici vaut pour l'appli ; celle des agendas se change dans Google Agenda.
      Sépare les mots par des virgules. Sans mot reconnu, la tâche va dans Perso.</p>
    <ul class="settings-list">
      ${categories.map((category) => `
        <li class="card" data-category="${escapeHtml(category.id)}">
          <div class="category-head">
            <input type="color" name="color" value="${escapeHtml(category.color)}" aria-label="Couleur de ${escapeHtml(category.name)}">
            <input type="text" name="name" value="${escapeHtml(category.name)}" maxlength="30" aria-label="Nom de la catégorie">
          </div>
          <textarea name="keywords" rows="2" autocapitalize="none" aria-label="Mots-clés de ${escapeHtml(category.name)}">${escapeHtml((category.keywords ?? []).join(', '))}</textarea>
        </li>`).join('')}
    </ul>
    <p class="hint">Astuce : écris <strong>#sport</strong> (ou #pro, #études, #perso) dans le champ rapide
      pour choisir la catégorie toi-même.</p>

    <p class="hint">Sur iPhone, ouvre toujours l'appli depuis son icône de l'écran d'accueil :
      Safari garde sa propre connexion, à part.</p>
    <p class="hint subtle">Mon QG · étape 5</p>`;

  renderAccount();
  renderAgenda();
  renderPhone();

  container.querySelector('[name="review_time"]').addEventListener('change', (event) => {
    if (!event.target.value) return;
    store.updateSettings({ review_time: event.target.value });
    showToast(`Bilan à ${event.target.value.replace(':', ' h ')}`);
  });
  container.querySelector('[name="light_mode"]').addEventListener('change', (event) => {
    store.updateSettings({ light_mode: event.target.checked });
    showToast(event.target.checked ? 'Mode léger activé' : 'Mode léger désactivé');
  });

  // Catégories : chaque champ est enregistré quand on le quitte
  container.querySelectorAll('[data-category]').forEach((card) => {
    card.addEventListener('change', ({ target }) => {
      const value = target.name === 'keywords'
        ? target.value.split(',').map((word) => word.trim()).filter(Boolean)
        : target.value.trim();
      const { id, name } = store.getCategory(card.dataset.category);
      if (target.name === 'name' && !value) { // un nom vide n'aurait pas de sens
        target.value = name;
        return;
      }
      store.updateCategory(id, { [target.name]: value });
      showToast('Catégorie enregistrée');
    });
  });
}
