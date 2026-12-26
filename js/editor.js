// Fenêtre « Modifier la tâche » : s'ouvre quand on touche le titre d'une tâche.

import store from './store.js';
import { PRIORITY_LABELS, DEFAULT_DURATION_MIN } from './config.js';
import { escapeHtml, capitalize, showToast } from './ui.js';

const dialog = document.getElementById('editor');
const form = document.getElementById('editor-form');
const fields = form.elements;

let currentId = null;
let afterChange = () => {};

// Ouvre la fenêtre pré-remplie avec la tâche. onChange est appelé après une modification.
export function openEditor(id, onChange) {
  const task = store.getTask(id);
  if (!task) return;
  currentId = id;
  afterChange = onChange;

  fields.category_id.innerHTML = store.getCategories()
    .map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('');
  fields.priority.innerHTML = Object.entries(PRIORITY_LABELS)
    .map(([value, label]) => `<option value="${value}">${capitalize(label)}</option>`).join('');

  fields.title.value = task.title;
  fields.due_date.value = task.due_date ?? '';
  fields.due_time.value = task.due_time ?? '';
  fields.priority.value = task.priority;
  fields.category_id.value = task.category_id ?? '';
  fields.duration_min.value = task.duration_min ?? DEFAULT_DURATION_MIN;
  fields.notes.value = task.notes ?? '';

  dialog.showModal();
}

// Enregistrer
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = fields.title.value.trim();
  if (!title) {
    fields.title.focus();
    return;
  }
  const dueDate = fields.due_date.value || null;
  const task = store.getTask(currentId);
  store.updateTask(currentId, {
    // Déplacée à un autre jour : elle n'est plus une priorité choisie au bilan
    is_top3: Boolean(task?.is_top3) && dueDate === task.due_date,
    title,
    due_date: dueDate,
    due_time: dueDate ? (fields.due_time.value || null) : null, // pas d'heure sans date
    priority: fields.priority.value,
    category_id: fields.category_id.value || null,
    duration_min: Number(fields.duration_min.value) || DEFAULT_DURATION_MIN,
    notes: fields.notes.value.trim(),
  });
  dialog.close();
  afterChange();
  showToast('Tâche modifiée');
});

// Annuler
form.querySelector('[data-action="cancel"]').addEventListener('click', () => dialog.close());

// Supprimer (après confirmation)
form.querySelector('[data-action="delete"]').addEventListener('click', () => {
  if (!confirm('Supprimer cette tâche ?')) return;
  store.removeTask(currentId);
  dialog.close();
  afterChange();
  showToast('Tâche supprimée');
});
