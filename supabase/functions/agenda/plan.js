// Fonction « agenda », partie calculs : ce que Google Agenda doit contenir.
// Ni réseau ni base ici, pour pouvoir tester (tests/agenda-tests.html).

export const APP_URL = 'https://spec82.github.io/mon-qg/';

const CALENDAR_PREFIX = 'QG · ';

// Le rappel du bilan a son propre agenda, pour ne pas encombrer les widgets des catégories
export const REVIEW_KEY = 'bilan';
const REVIEW_CALENDAR = { key: REVIEW_KEY, name: `${CALENDAR_PREFIX}Bilan` };
const REVIEW_FIRST_DAY = '2026-12-26'; // date fixe : l'événement se répète ensuite chaque jour
const REVIEW_DURATION_MIN = 10;

// Tâche sans heure : notification la veille à 20 h (240 minutes avant minuit)
const DAY_BEFORE_MINUTES = 240;

// La journée finit à 4 h du matin, comme dans js/review.js
const NIGHT_HOURS = 4;

export const DEFAULT_SETTINGS = { review_time: '20:00', reminder_minutes: 15, timezone: 'Europe/Paris' };

// ---------- Dates ----------

// Le jour en cours dans le fuseau demandé, au format AAAA-MM-JJ
export function currentDay(now, timeZone) {
  const shifted = new Date(now.getTime() - NIGHT_HOURS * 3600 * 1000);
  return shifted.toLocaleDateString('sv-SE', { timeZone }); // la Suède écrit AAAA-MM-JJ
}

// Ajoute des minutes à une date et une heure locales : ('2026-12-26', '23:45', 30) → '2026-12-27T00:15:00'
export function addMinutes(date, time, minutes) {
  const moment = new Date(`${date}T${time}:00Z`);
  return new Date(moment.getTime() + minutes * 60000).toISOString().slice(0, 19);
}

// ---------- Événements ----------

// Début, fin et rappel. Sans heure : événement « toute la journée ».
function timing({ date, time, duration }, { timezone, reminder_minutes }) {
  if (!time) {
    return {
      start: { date },
      end: { date: addMinutes(date, '00:00', 24 * 60).slice(0, 10) }, // Google attend le lendemain
      transparency: 'transparent', // ne compte pas comme un créneau occupé
      reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: DAY_BEFORE_MINUTES }] },
    };
  }
  const clock = time.slice(0, 5);
  return {
    start: { dateTime: addMinutes(date, clock, 0), timeZone: timezone },
    end: { dateTime: addMinutes(date, clock, duration), timeZone: timezone },
    transparency: 'opaque',
    reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: reminder_minutes }] },
  };
}

// Événement Google d'une tâche. Une tâche non faite d'un jour passé glisse à aujourd'hui,
// comme dans l'appli.
export function taskEvent(task, settings, today) {
  const date = task.due_date < today ? today : task.due_date;
  return {
    summary: task.title,
    description: [task.notes, `Gérer cette tâche : ${APP_URL}`].filter(Boolean).join('\n\n'),
    status: 'confirmed',
    ...timing({ date, time: task.due_time, duration: task.duration_min }, settings),
  };
}

// Rendez-vous créé avec « Événement » dans le champ rapide
export function appointmentEvent({ title, date, time, duration }, settings) {
  return { summary: title, status: 'confirmed', ...timing({ date, time, duration }, settings) };
}

// Rappel du bilan : tous les jours à l'heure réglée, notification à l'heure pile
export function reviewEvent({ review_time, timezone }) {
  const clock = review_time.slice(0, 5);
  return {
    summary: 'Bilan du soir',
    description: `Ouvre l'icône QG, ou : ${APP_URL}#bilan`,
    status: 'confirmed',
    start: { dateTime: addMinutes(REVIEW_FIRST_DAY, clock, 0), timeZone: timezone },
    end: { dateTime: addMinutes(REVIEW_FIRST_DAY, clock, REVIEW_DURATION_MIN), timeZone: timezone },
    recurrence: ['RRULE:FREQ=DAILY'],
    transparency: 'transparent',
    reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 0 }] },
  };
}

// ---------- Ce que Google Agenda doit contenir ----------

// Un agenda par catégorie, plus celui du bilan
export function wantedCalendars(categories) {
  return [
    ...categories.map(({ id, name }) => ({ key: id, name: `${CALENDAR_PREFIX}${name}` })),
    REVIEW_CALENDAR,
  ];
}

// Un événement par tâche à faire qui a une date, plus le rappel du bilan.
// L'identifiant de l'événement vient de celui de la tâche : pas de doublon possible.
export function wantedEvents({ tasks, categories, settings, today }) {
  const known = new Set(categories.map((category) => category.id));
  const fallback = known.has('perso') ? 'perso' : categories[0]?.id;
  const events = tasks
    .filter((task) => task.status === 'todo' && !task.deleted_at && task.due_date)
    .map((task) => ({
      key: task.id,
      eventId: task.id.replaceAll('-', ''),
      calendarKey: known.has(task.category_id) ? task.category_id : fallback,
      event: taskEvent(task, settings, today),
    }))
    .filter((item) => item.calendarKey);
  events.push({ key: REVIEW_KEY, eventId: 'bilandusoir', calendarKey: REVIEW_KEY, event: reviewEvent(settings) });
  return events.map((item) => ({ ...item, fingerprint: JSON.stringify(item.event) }));
}

// Compare avec ce qui a déjà été écrit, et renvoie seulement ce qu'il reste à faire.
// calendarIds : { pro: 'identifiant Google', … } ; saved : lignes de la table google_events
export function planChanges(wanted, saved, calendarIds) {
  const savedByKey = new Map(saved.map((row) => [row.key, row]));
  const wantedKeys = new Set(wanted.map((item) => item.key));
  const toDelete = saved.filter((row) => !wantedKeys.has(row.key));
  const toWrite = [];
  for (const item of wanted) {
    const calendarId = calendarIds[item.calendarKey];
    const before = savedByKey.get(item.key);
    if (before?.calendar_id === calendarId && before.fingerprint === item.fingerprint) continue;
    // Changement de catégorie : on retire l'événement de l'ancien agenda
    const moved = before && before.calendar_id !== calendarId;
    toWrite.push({ ...item, calendarId, exists: Boolean(before) && !moved, oldCalendarId: moved ? before.calendar_id : null });
  }
  return { toDelete, toWrite };
}
