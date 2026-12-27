// Analyse d'une phrase en français tapée dans le champ rapide.
// Exemple : « Réviser TOEIC vendredi 18h »
//   → titre « Réviser TOEIC », vendredi, 18:00, catégorie Études, priorité moyenne.
// Cette fonction n'enregistre rien : elle renvoie seulement ce qu'elle a compris.

import {
  addDays, toISODate, currentTime, daysBetween, formatDayLabel, formatLongDate,
} from './dates.js';
import { DEFAULT_CATEGORY_ID, PRIORITY_LABELS } from './config.js';

// Un « mot » commence en début de phrase ou après un espace (gardé dans la recherche)
const START = '(^|\\s)';
// … et se termine par un espace, une ponctuation ou la fin de la phrase
const END = '(?=[\\s,.;:!?]|$)';
// Moment de la journée dit après un jour : « demain matin », « vendredi soir ».
// (Pas « midi » : c'est une heure.)
const MOMENT = '(?:\\s+(?:matin|soir|apr[eè]s[-\\s]?midi))?';

const WEEKDAY_INDEX = {
  dimanche: 0, lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6,
};

// Noms de mois acceptés (sans accents) → numéro du mois (0 = janvier)
const MONTH_INDEX = {
  janvier: 0, janv: 0, jan: 0, fevrier: 1, fevr: 1, fev: 1, mars: 2, avril: 3, avr: 3,
  mai: 4, juin: 5, juillet: 6, juil: 6, aout: 7, septembre: 8, sept: 8, sep: 8,
  octobre: 9, oct: 9, novembre: 10, nov: 10, decembre: 11, dec: 11,
};

// Met en minuscules et retire les accents : « Réviser » → « reviser »
export function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

// Cherche le premier passage du texte qui correspond au motif ET que `read` accepte.
// Renvoie la valeur lue et le texte sans ce passage, ou null si rien ne correspond.
function extract(text, pattern, read) {
  const regex = new RegExp(pattern, 'giu');
  for (const match of text.matchAll(regex)) {
    const value = read(match);
    if (value !== null && value !== undefined) {
      const rest = `${text.slice(0, match.index)} ${text.slice(match.index + match[0].length)}`;
      return { value, rest };
    }
  }
  return null;
}

// Construit une date à partir d'un jour et d'un mois. Sans année précisée,
// une date déjà passée cette année est placée l'année prochaine.
function buildDate(day, month, year, today) {
  let fullYear = year ?? today.getFullYear();
  if (fullYear < 100) fullYear += 2000;
  let date = new Date(fullYear, month, day);
  if (date.getMonth() !== month || date.getDate() !== day) return null; // ex. 31/02
  if (year === null && date < today) date = new Date(fullYear + 1, month, day);
  return toISODate(date);
}

// Les règles de dates, essayées dans l'ordre. La première qui trouve quelque chose gagne.
function dateRules(today) {
  return [
    // après-demain
    [START + 'apr[eè]s[-\\s]?demain' + MOMENT + END, () => toISODate(addDays(today, 2))],
    // demain
    [START + 'demain' + MOMENT + END, () => toISODate(addDays(today, 1))],
    // aujourd'hui, ce soir, ce matin, cet après-midi, ce midi
    [START + "(?:aujourd['’]?hui|auj|ce\\s+soir|ce\\s+matin|ce\\s+midi|cet\\s+apr[eè]s[-\\s]?midi)" + END,
      () => toISODate(today)],
    // lundi … dimanche : la prochaine fois que ce jour arrive (jamais aujourd'hui)
    [START + '(?:(?:ce|le)\\s+)?(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)(?:\\s+prochain)?' + MOMENT + END,
      (m) => {
        const target = WEEKDAY_INDEX[m[2].toLowerCase()];
        const diff = ((target - today.getDay() + 7) % 7) || 7;
        return toISODate(addDays(today, diff));
      }],
    // 12/12, le 12/12, le 12/12/2026
    [START + '(?:le\\s+)?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}|\\d{2}))?' + END,
      (m) => buildDate(Number(m[2]), Number(m[3]) - 1, m[4] ? Number(m[4]) : null, today)],
    // 12 décembre, le 1er janvier, 15 janv. 2027
    [START + '(?:le\\s+)?(1er|\\d{1,2})\\s+(\\p{L}+)\\.?(?:\\s+(\\d{4}))?' + END,
      (m) => {
        const month = MONTH_INDEX[normalize(m[3])];
        if (month === undefined) return null; // « 2 baguettes » n'est pas une date
        const day = m[2].toLowerCase() === '1er' ? 1 : Number(m[2]);
        return buildDate(day, month, m[4] ? Number(m[4]) : null, today);
      }],
  ];
}

// Les règles d'heure : « 18h », « 18h30 », « 18:30 », « à 9h », « 18 heures et demie », « midi »
const SPOKEN_MINUTES = { quart: 15, demi: 30, demie: 30 };
const TIME_RULES = [
  [START + '(pendant\\s+|durant\\s+)?(?:(?:à|a|vers)\\s+)?(\\d{1,2})'
    + '(?:\\s?(?:heures?|h)(?:\\s?(\\d{2})|\\s+et\\s+(quart|demie?))?|:(\\d{2}))' + END,
    (m) => {
      if (m[2]) return null; // « pendant 2 heures » est une durée, pas une heure
      const hours = Number(m[3]);
      const minutes = Number(m[4] ?? m[6] ?? SPOKEN_MINUTES[m[5]?.toLowerCase()] ?? 0);
      if (hours > 23 || minutes > 59) return null;
      return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    }],
  [START + '(?:(?:à|a|vers)\\s+)?midi' + END, () => '12:00'],
];

// Devine la catégorie d'après les mots-clés. Renvoie l'id de la catégorie.
export function guessCategory(title, categories) {
  const words = ` ${normalize(title).replace(/[^a-z0-9]+/g, ' ').trim()} `;
  for (const category of categories) {
    for (const keyword of category.keywords ?? []) {
      const key = normalize(keyword).replace(/[^a-z0-9]+/g, ' ').trim();
      if (key && words.includes(` ${key} `)) return category.id;
    }
  }
  const fallback = categories.find((c) => c.id === DEFAULT_CATEGORY_ID) ?? categories[0];
  return fallback ? fallback.id : null;
}

// Nettoie le titre : espaces en trop, petits mots restés seuls à la fin, majuscule.
function cleanTitle(text) {
  let title = text.replace(/\s+/g, ' ').trim();
  title = title.replace(/(?:\s+(?:le|à|a|pour|vers|ce|cet|cette|au))+$/iu, '');
  title = title.replace(/^[\s,;:.\-–]+|[\s,;:.\-–]+$/g, '');
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/**
 * Analyse une phrase du champ rapide.
 * @param {string} text   la phrase tapée
 * @param {object} options
 * @param {Array}  options.categories  liste des catégories (avec leurs mots-clés)
 * @param {Date}   options.now         date et heure actuelles (modifiable pour les tests)
 * @returns {{title, due_date, due_time, priority, category_id}}
 */
export function parseQuickInput(text, { categories = [], now = new Date() } = {}) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let rest = ` ${text} `;
  let priority = 'medium';
  let dueDate = null;
  let dueTime = null;
  let categoryId = null;

  // 1. Priorité : « urgent » ou « ! »
  const urgentWord = extract(rest, START + '(?:urgent|urgente|urgemment|asap)' + END, () => true);
  if (urgentWord) { priority = 'urgent'; rest = urgentWord.rest; }
  if (rest.includes('!')) { priority = 'urgent'; rest = rest.replace(/!+/g, ' '); }

  // 2. Date
  for (const [pattern, read] of dateRules(today)) {
    const found = extract(rest, pattern, read);
    if (found) { dueDate = found.value; rest = found.rest; break; }
  }

  // 3. Heure
  for (const [pattern, read] of TIME_RULES) {
    const found = extract(rest, pattern, read);
    if (found) { dueTime = found.value; rest = found.rest; break; }
  }

  // Une heure sans date : aujourd'hui, ou demain si l'heure est déjà passée
  if (dueTime && !dueDate) {
    dueDate = toISODate(dueTime > currentTime(now) ? today : addDays(today, 1));
  }

  // 4. Catégorie forcée avec un # : « #sport »
  const tag = extract(rest, START + '#([\\p{L}\\p{N}_-]+)' + END, (m) => {
    const wanted = normalize(m[2]);
    const category = categories.find((c) => normalize(c.name).startsWith(wanted));
    return category ? category.id : null;
  });
  if (tag) { categoryId = tag.value; rest = tag.rest; }

  // 5. Titre : ce qui reste. S'il ne reste rien, on garde la phrase entière.
  const title = cleanTitle(rest) || cleanTitle(text);

  // 6. Catégorie devinée par les mots-clés (si pas de #)
  if (!categoryId) categoryId = guessCategory(title, categories);

  return { title, due_date: dueDate, due_time: dueTime, priority, category_id: categoryId };
}

// Résumé en une ligne de ce qui a été compris : « Vendredi 18:00 · Études · moyenne »
export function summarize(parsed, categories, now = new Date()) {
  const parts = [];
  if (parsed.due_date) {
    const day = formatDayLabel(parsed.due_date, toISODate(now));
    parts.push(parsed.due_time ? `${day} ${parsed.due_time}` : day);
  } else {
    parts.push('Inbox');
  }
  const category = categories.find((c) => c.id === parsed.category_id);
  if (category) parts.push(category.name);
  parts.push(PRIORITY_LABELS[parsed.priority]);
  return parts.join(' · ');
}

// Réponse lue par Siri : « Ajouté : réviser TOEIC, vendredi 18 h »
export function speakAdded(parsed, now = new Date(), { isEvent = false } = {}) {
  // Pas de majuscule au milieu d'une phrase, sauf pour un sigle (« TOEIC »)
  const title = parsed.title.replace(/^\p{Lu}(?=\p{Ll})/u, (letter) => letter.toLowerCase());
  if (!parsed.due_date) return `Ajouté dans l'Inbox : ${title}`;
  return `${isEvent ? 'Dans ton agenda' : 'Ajouté'} : ${title}, ${speakWhen(parsed, now)}`;
}

// « demain 18 h », « vendredi », « samedi 9 janvier 9 h 30 »
export function speakWhen({ due_date, due_time }, now = new Date()) {
  const today = toISODate(now);
  const isSoon = Math.abs(daysBetween(today, due_date)) < 7;
  const day = isSoon ? formatDayLabel(due_date, today).toLowerCase() : formatLongDate(due_date);
  if (!due_time) return day;
  const [hours, minutes] = due_time.split(':');
  return `${day} ${Number(hours)} h${minutes === '00' ? '' : ` ${minutes}`}`;
}
