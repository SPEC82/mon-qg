// Outils de dates. Tout est en heure locale (celle du téléphone ou du PC).
// Formats utilisés partout dans l'appli :
//   date  → "AAAA-MM-JJ" (ex. "2026-12-11")
//   heure → "HH:MM"      (ex. "18:00")

export const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet',
  'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const WEEKDAYS_SHORT = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.',
  'août', 'sept.', 'oct.', 'nov.', 'déc.'];

// Date → "AAAA-MM-JJ"
export function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// "AAAA-MM-JJ" → Date (à minuit)
export function fromISODate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

// Date du jour au format "AAAA-MM-JJ"
export function todayISO(now = new Date()) {
  return toISODate(now);
}

// Jour local d'un instant enregistré ("2026-12-26T21:30:00.000Z" → "2026-12-26")
export function dayOf(timestamp) {
  return timestamp ? toISODate(new Date(timestamp)) : null;
}

// Ajoute (ou retire) des jours à une date
export function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

// Nombre de jours de la date A à la date B (positif si B est après A)
export function daysBetween(isoA, isoB) {
  return Math.round((fromISODate(isoB) - fromISODate(isoA)) / 86400000);
}

// Heure actuelle au format "HH:MM"
export function currentTime(now = new Date()) {
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

// L'heure qu'il est dans un fuseau, quel que soit celui de la machine.
// Sert aux fonctions de Supabase, qui tournent à l'heure de Londres.
export function inTimeZone(date, timeZone) {
  return new Date(date.toLocaleString('sv-SE', { timeZone }).replace(' ', 'T')); // AAAA-MM-JJ HH:MM:SS
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Libellé court d'un jour : "Aujourd'hui", "Demain", "Vendredi", "Ven. 19 déc."
export function formatDayLabel(iso, todayIso = todayISO()) {
  const diff = daysBetween(todayIso, iso);
  if (diff === 0) return "Aujourd'hui";
  if (diff === 1) return 'Demain';
  if (diff === 2) return 'Après-demain';
  if (diff === -1) return 'Hier';
  const date = fromISODate(iso);
  if (diff > 2 && diff < 7) return capitalize(WEEKDAYS[date.getDay()]);
  return capitalize(formatShortDate(iso, todayIso));
}

// "ven. 19 déc." (l'année est ajoutée si ce n'est pas l'année en cours)
export function formatShortDate(iso, todayIso = todayISO()) {
  const date = fromISODate(iso);
  const sameYear = date.getFullYear() === fromISODate(todayIso).getFullYear();
  const year = sameYear ? '' : ` ${date.getFullYear()}`;
  return `${WEEKDAYS_SHORT[date.getDay()]} ${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}${year}`;
}

// "19 déc."
export function formatDayMonth(iso) {
  const date = fromISODate(iso);
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
}

// "dimanche 6 décembre"
export function formatLongDate(iso) {
  const date = fromISODate(iso);
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}
