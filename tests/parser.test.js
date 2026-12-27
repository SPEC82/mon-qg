// Tests de l'analyse des phrases (js/parser.js).
// Pour les lancer : ouvre tests/parser-tests.html avec le serveur local (voir NOTES.md).
// Chaque test donne une phrase et ce que l'appli doit comprendre.
// La date de référence est fixe : dimanche 6 décembre 2026, 10 h.

import { parseQuickInput, speakAdded, summarize } from '../js/parser.js';
import { DEFAULT_CATEGORIES } from '../js/config.js';

const NOW = new Date(2026, 11, 6, 10, 0);
const categories = DEFAULT_CATEGORIES;

const CASES = [
  ['Réviser TOEIC vendredi 18h',
    { title: 'Réviser TOEIC', due_date: '2026-12-11', due_time: '18:00', category_id: 'etudes', priority: 'medium' }],
  ['Appeler la banque demain',
    { title: 'Appeler la banque', due_date: '2026-12-07', due_time: null, category_id: 'perso', priority: 'medium' }],
  ['Rendre rapport le 12/12 14h30 urgent',
    { title: 'Rendre rapport', due_date: '2026-12-12', due_time: '14:30', category_id: 'etudes', priority: 'urgent' }],
  ['Acheter du pain',
    { title: 'Acheter du pain', due_date: null, due_time: null, category_id: 'perso', priority: 'medium' }],
  ["Séance salle aujourd'hui 18h30",
    { title: 'Séance salle', due_date: '2026-12-06', due_time: '18:30', category_id: 'sport' }],
  ['Chantier réunion après-demain 7h30',
    { title: 'Chantier réunion', due_date: '2026-12-08', due_time: '07:30', category_id: 'pro' }],
  ['Payer le loyer le 05/01',
    { title: 'Payer le loyer', due_date: '2027-01-05' }],
  ['Appeler maman !',
    { title: 'Appeler maman', priority: 'urgent', due_date: null }],
  ['Footing dimanche',
    { title: 'Footing', due_date: '2026-12-13', category_id: 'sport' }],
  ['Dentiste le 15 janvier à 9h',
    { title: 'Dentiste', due_date: '2027-01-15', due_time: '09:00', category_id: 'perso' }],
  ['Rdv 31/02',
    { title: 'Rdv 31/02', due_date: null }],
  ['Acheter 2 baguettes',
    { title: 'Acheter 2 baguettes', due_date: null, due_time: null }],
  ['Appeler Paul 18h',
    { title: 'Appeler Paul', due_date: '2026-12-06', due_time: '18:00' }],
  ['Appeler Paul 8h',
    { title: 'Appeler Paul', due_date: '2026-12-07', due_time: '08:00' }],
  ['Course à pied #perso demain',
    { title: 'Course à pied', due_date: '2026-12-07', category_id: 'perso' }],
  ['réviser maths vendredi prochain à 14h',
    { title: 'Réviser maths', due_date: '2026-12-11', due_time: '14:00', category_id: 'etudes' }],
  ['Déjeuner avec Léa à midi demain',
    { title: 'Déjeuner avec Léa', due_date: '2026-12-07', due_time: '12:00' }],
  ['Rendre rapport pour le 12/12',
    { title: 'Rendre rapport', due_date: '2026-12-12' }],
  ['demain 18h',
    { title: 'Demain 18h', due_date: '2026-12-07', due_time: '18:00' }],
  ['Appeler le client lundi',
    { title: 'Appeler le client', due_date: '2026-12-07', category_id: 'pro' }],
  ['Rendre le TP le 1er février',
    { title: 'Rendre le TP', due_date: '2027-02-01', category_id: 'etudes' }],
  // Phrases dictées
  ['Réviser TOEIC vendredi à 18 heures.',
    { title: 'Réviser TOEIC', due_date: '2026-12-11', due_time: '18:00' }],
  ['Appeler Paul demain à 8 heures 30',
    { title: 'Appeler Paul', due_date: '2026-12-07', due_time: '08:30' }],
  ['Appeler Paul demain à 8 heures et demie',
    { title: 'Appeler Paul', due_date: '2026-12-07', due_time: '08:30' }],
  ['Courir demain matin',
    { title: 'Courir', due_date: '2026-12-07', due_time: null, category_id: 'sport' }],
  ['Dîner avec Marie vendredi soir à 20h',
    { title: 'Dîner avec Marie', due_date: '2026-12-11', due_time: '20:00' }],
  ['Déjeuner demain midi',
    { title: 'Déjeuner', due_date: '2026-12-07', due_time: '12:00' }],
  ['Réviser pendant 2 heures demain',
    { title: 'Réviser pendant 2 heures', due_date: '2026-12-07', due_time: null }],
];

const SUMMARY_CASES = [
  ['Réviser TOEIC vendredi 18h', 'Vendredi 18:00 · Études · moyenne'],
  ['Acheter du pain', 'Inbox · Perso · moyenne'],
  ['Rendre rapport le 12/12 14h30 urgent', 'Samedi 14:30 · Études · urgente'],
  ['Payer le loyer le 05/01', 'Mar. 5 janv. 2027 · Perso · moyenne'],
  ['Appeler la banque demain', 'Demain · Perso · moyenne'],
];

// Ce que Siri répond
const SPOKEN_CASES = [
  ['Réviser TOEIC vendredi 18h', 'Ajouté : réviser TOEIC, vendredi 18 h'],
  ['TOEIC demain 9h30', 'Ajouté : TOEIC, demain 9 h 30'],
  ['Acheter du pain', "Ajouté dans l'Inbox : acheter du pain"],
  ['Payer le loyer le 05/01', 'Ajouté : payer le loyer, mardi 5 janvier'],
];

const results = [];

for (const [input, expected] of CASES) {
  const parsed = parseQuickInput(input, { categories, now: NOW });
  const errors = Object.entries(expected)
    .filter(([key, value]) => parsed[key] !== value)
    .map(([key, value]) => `${key} : attendu « ${value} », obtenu « ${parsed[key]} »`);
  results.push({ input, ok: errors.length === 0, errors });
}

for (const [input, expected] of SUMMARY_CASES) {
  const parsed = parseQuickInput(input, { categories, now: NOW });
  const summary = summarize(parsed, categories, NOW);
  const ok = summary === expected;
  results.push({ input: `Résumé : ${input}`, ok, errors: ok ? [] : [`attendu « ${expected} », obtenu « ${summary} »`] });
}

for (const [input, expected] of SPOKEN_CASES) {
  const spoken = speakAdded(parseQuickInput(input, { categories, now: NOW }), NOW);
  const ok = spoken === expected;
  results.push({ input: `Siri : ${input}`, ok, errors: ok ? [] : [`attendu « ${expected} », obtenu « ${spoken} »`] });
}

// Affichage des résultats dans la page
const failed = results.filter((r) => !r.ok).length;
document.title = failed ? `ÉCHEC (${failed})` : `OK (${results.length})`;
document.getElementById('summary').textContent = failed
  ? `${failed} test(s) en échec sur ${results.length}`
  : `Les ${results.length} tests passent`;
document.getElementById('results').innerHTML = results.map((r) => `
  <li class="${r.ok ? 'ok' : 'ko'}">
    ${r.ok ? '✓' : '✗'} ${r.input}
    ${r.errors.map((e) => `<div class="err">${e}</div>`).join('')}
  </li>`).join('');
