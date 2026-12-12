// Petits outils d'affichage partagés par les autres fichiers.

// Protège un texte avant de l'insérer dans la page
// (un titre qui contient « < » ou « & » ne doit pas casser l'affichage).
export function escapeHtml(text) {
  const replacements = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text ?? '').replace(/[&<>"']/g, (char) => replacements[char]);
}

// Met une majuscule à la première lettre
export function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Accorde un mot au pluriel : plural(3, 'tâche') → « 3 tâches »
export function plural(count, word) {
  return `${count} ${word}${count > 1 ? 's' : ''}`;
}

let toastTimer = null;

// Affiche un petit message en bas de l'écran, qui disparaît tout seul
export function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2500);
}
