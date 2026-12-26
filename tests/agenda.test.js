// Tests de Google Agenda (calculs seulement, rien n'est envoyé à Google).
// Pour les lancer : ouvre /tests/agenda-tests.html sur le serveur local.

import {
  addMinutes, appointmentEvent, currentDay, planChanges, reviewEvent, taskEvent, wantedCalendars, wantedEvents,
} from '../supabase/functions/agenda/plan.js';
import { findConflict } from '../js/agenda.js';

const TODAY = '2026-12-26';
const SETTINGS = { review_time: '20:00:00', reminder_minutes: 15, timezone: 'Europe/Paris' };
const CATEGORIES = [
  { id: 'pro', name: 'Pro', color: '#3b7ddd' },
  { id: 'sport', name: 'Sport', color: '#e07b39' },
  { id: 'perso', name: 'Perso', color: '#2f9e8f' },
];
const CALENDARS = { pro: 'cal-pro', sport: 'cal-sport', perso: 'cal-perso', bilan: 'cal-bilan' };

const task = (fields = {}) => ({
  id: '11111111-2222-4333-8444-555555555555', title: 'Réviser', notes: '', due_date: TODAY, due_time: '18:00:00',
  duration_min: 30, category_id: 'pro', status: 'todo', deleted_at: null, ...fields,
});
const wanted = (tasks, settings = SETTINGS, today = TODAY) =>
  wantedEvents({ tasks, categories: CATEGORIES, settings, today });
// Ce que la base retient une fois tout écrit
const saved = (items) => items.map((item) => ({
  key: item.key, calendar_id: CALENDARS[item.calendarKey], event_id: item.eventId, fingerprint: item.fingerprint,
}));

function equal(actual, expected, what) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${what} : attendu « ${JSON.stringify(expected)} », obtenu « ${JSON.stringify(actual)} »`);
  }
}

const TESTS = {
  'La journée finit à 4 h, heure de Paris, été comme hiver': () => {
    const days = ['2026-12-26T22:30:00Z', '2026-12-27T02:59:00Z', '2026-12-27T03:00:00Z',
      '2026-07-14T01:59:00Z', '2026-07-14T02:00:00Z'].map((now) => currentDay(new Date(now), 'Europe/Paris'));
    equal(days, ['2026-12-26', '2026-12-26', '2026-12-27', '2026-07-13', '2026-07-14'], 'jours');
  },

  'Une tâche qui finit après minuit': () => {
    equal(addMinutes('2026-12-31', '23:45', 30), '2027-01-01T00:15:00', 'fin');
  },

  'Tâche avec heure : durée prévue, rappel réglable, créneau occupé': () => {
    const event = taskEvent(task(), { ...SETTINGS, reminder_minutes: 30 }, TODAY);
    equal([event.start, event.end, event.reminders.overrides, event.transparency], [
      { dateTime: '2026-12-26T18:00:00', timeZone: 'Europe/Paris' },
      { dateTime: '2026-12-26T18:30:00', timeZone: 'Europe/Paris' },
      [{ method: 'popup', minutes: 30 }], 'opaque'], 'événement');
  },

  'Tâche sans heure : toute la journée, rappel la veille à 20 h': () => {
    const event = taskEvent(task({ due_date: '2026-12-31', due_time: null }), SETTINGS, TODAY);
    equal([event.start, event.end, event.reminders.overrides, event.transparency], [
      { date: '2026-12-31' }, { date: '2027-01-01' }, [{ method: 'popup', minutes: 240 }], 'transparent'], 'événement');
  },

  'Une tâche non faite hier est placée aujourd\'hui': () => {
    equal(taskEvent(task({ due_date: '2026-12-20' }), SETTINGS, TODAY).start.dateTime, '2026-12-26T18:00:00', 'début');
  },

  'Le bilan se répète chaque jour à l\'heure réglée': () => {
    const event = reviewEvent({ ...SETTINGS, review_time: '21:15' });
    equal([event.start.dateTime.slice(11), event.recurrence, event.reminders.overrides],
      ['21:15:00', ['RRULE:FREQ=DAILY'], [{ method: 'popup', minutes: 0 }]], 'événement');
  },

  'Un agenda par catégorie, plus celui du bilan': () => {
    equal(wantedCalendars(CATEGORIES).map((calendar) => calendar.name),
      ['QG · Pro', 'QG · Sport', 'QG · Perso', 'QG · Bilan'], 'agendas');
  },

  'Seules les tâches à faire et datées vont dans Google Agenda': () => {
    const items = wanted([task(), task({ id: 'b', status: 'done' }), task({ id: 'c', due_date: null }),
      task({ id: 'd', deleted_at: '2026-12-26T10:00:00Z' })]);
    equal(items.map((item) => item.key), [task().id, 'bilan'], 'événements');
  },

  'Une catégorie inconnue va dans Perso': () => {
    equal(wanted([task({ category_id: 'disparue' })])[0].calendarKey, 'perso', 'agenda');
  },

  'Les identifiants sont acceptés par Google': () => {
    const ids = wanted([task()]).map((item) => item.eventId);
    equal(ids.every((id) => /^[a-v0-9]{5,1024}$/.test(id)), true, ids.join(', '));
  },

  'Rien n\'a changé : rien à écrire': () => {
    const items = wanted([task()]);
    equal(planChanges(items, saved(items), CALENDARS), { toDelete: [], toWrite: [] }, 'travail');
  },

  'Nouvelle tâche, tâche modifiée, tâche faite': () => {
    const before = wanted([task(), task({ id: 'faite' })]);
    const after = wanted([task({ title: 'Réviser TOEIC' }), task({ id: 'nouvelle' })]);
    const { toDelete, toWrite } = planChanges(after, saved(before), CALENDARS);
    equal(toDelete.map((row) => row.key), ['faite'], 'supprimées');
    equal(toWrite.map((item) => [item.key, item.exists]), [[task().id, true], ['nouvelle', false]], 'écrites');
  },

  'Changer de catégorie déplace l\'événement d\'un agenda à l\'autre': () => {
    const before = wanted([task()]);
    const { toWrite } = planChanges(wanted([task({ category_id: 'sport' })]), saved(before), CALENDARS);
    equal(toWrite.map((item) => [item.oldCalendarId, item.calendarId, item.exists]), [['cal-pro', 'cal-sport', false]], 'écrites');
  },

  'Changer le rappel met à jour les tâches avec heure, et elles seules': () => {
    const tasks = [task(), task({ id: 'journee', due_time: null })];
    const { toWrite } = planChanges(wanted(tasks, { ...SETTINGS, reminder_minutes: 60 }), saved(wanted(tasks)), CALENDARS);
    equal(toWrite.map((item) => item.key), [task().id], 'écrites');
  },

  'Rendez-vous : une heure par défaut choisie par l\'appli': () => {
    const event = appointmentEvent({ title: 'Dentiste', date: TODAY, time: '14:00', duration: 60 }, SETTINGS);
    equal([event.summary, event.end.dateTime], ['Dentiste', '2026-12-26T15:00:00'], 'événement');
  },

  'Créneau déjà pris : par une tâche, puis par un autre agenda': () => {
    const tasks = [task({ title: 'Séance jambes', due_time: '18:00', duration_min: 60 })];
    const busy = [{ start: new Date(2026, 11, 26, 14).toISOString(), end: new Date(2026, 11, 26, 15).toISOString() }];
    const at = (time) => findConflict({ due_date: TODAY, due_time: time }, tasks, busy);
    equal([at('18:30'), at('19:00'), at('17:30'), at('17:31'), at('14:45'), at('15:00'), at(null)],
      ['Séance jambes, 18:00', null, null, 'Séance jambes, 18:00', 'de 14:00 à 15:00', null, null], 'créneaux');
  },
};

// Lance les tests et affiche les résultats
const results = Object.entries(TESTS).map(([name, test]) => {
  try {
    test();
    return { name, ok: true };
  } catch (error) {
    return { name, ok: false, error: error.message };
  }
});
const failed = results.filter((result) => !result.ok).length;
document.title = failed ? `ÉCHEC (${failed})` : `OK (${results.length})`;
document.getElementById('summary').textContent = failed
  ? `${failed} test(s) en échec sur ${results.length}`
  : `Les ${results.length} tests passent`;
document.getElementById('results').replaceChildren(...results.map(({ name, ok, error }) => {
  const item = document.createElement('li');
  item.className = ok ? 'ok' : 'ko';
  item.textContent = `${ok ? '✓' : '✗'} ${name}${error ? ` — ${error}` : ''}`;
  return item;
}));
