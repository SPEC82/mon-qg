// Tests de Siri et du widget. Pour les lancer : ouvre /tests/widget-tests.html sur le serveur local.
// Tout se passe en mémoire : ni réseau, ni vraies tâches.

import { inTimeZone, toISODate, currentTime } from '../js/dates.js';
import { buildWidgetDay } from '../js/day.js';
import { hashToken, newToken } from '../js/tokens.js';

const CATEGORIES = [{ id: 'pro', color: '#3b7ddd' }, { id: 'perso', color: '#2f9e8f' }];
const DAY = '2026-12-28';
const at = (hours, minutes = 0, day = 28) => new Date(2026, 11, day, hours, minutes);

let count = 0;
function task(title, fields = {}) {
  count += 1;
  return {
    title, due_date: DAY, due_time: null, priority: 'medium', category_id: 'perso', status: 'todo',
    is_top3: false, done_at: null, created_at: `2026-12-20T10:00:${String(count).padStart(2, '0')}.000Z`, ...fields,
  };
}

const widgetAt = (now, tasks) => buildWidgetDay({ tasks, categories: CATEGORIES, now });
const titles = (items) => items.map((item) => item.title).join(', ');

function equal(actual, expected, what) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${what} : attendu « ${JSON.stringify(expected)} », obtenu « ${JSON.stringify(actual)} »`);
  }
}

const TESTS = {
  'Les priorités choisies au bilan passent en premier, puis les urgentes': () => {
    const day = widgetAt(at(9), [
      task('Normale'), task('Urgente', { priority: 'urgent' }), task('Choisie', { is_top3: true }), task('Autre'),
    ]);
    equal(titles(day.top), 'Choisie, Urgente, Normale', 'priorités');
    equal(day.others, 1, 'autres');
  },

  'Une priorité faite reste visible, mais ne compte plus dans les autres': () => {
    const done = { status: 'done', done_at: at(8).toISOString() };
    const day = widgetAt(at(9), [
      task('A', { is_top3: true, ...done }), task('B', { is_top3: true }), task('C', { is_top3: true }),
      task('D', done), task('E'),
    ]);
    equal([titles(day.top), day.top[0].done, day.others], ['A, B, C', true, 1], 'journée');
  },

  "Une tâche faite hier n'apparaît plus": () => {
    const day = widgetAt(at(9), [task('Hier', { due_date: '2026-12-27', status: 'done', done_at: at(20, 0, 27).toISOString() })]);
    equal([day.top.length, day.others], [0, 0], 'journée');
  },

  'Une tâche non faite des jours passés compte pour aujourd\'hui, comme dans l\'appli': () => {
    const day = widgetAt(at(9), [task('Vieille', { due_date: '2026-12-20' }), task('Urgente', { priority: 'urgent' })]);
    equal(titles(day.top), 'Urgente, Vieille', 'priorités'); // même jour après report : l'urgence décide
  },

  'Entre minuit et 4 h, la veille est encore là': () => {
    const day = widgetAt(at(1), [task('Hier soir', { due_date: '2026-12-27' }), task('Demain', { due_date: '2026-12-29' })]);
    equal([day.day, titles(day.top)], [DAY, 'Hier soir'], 'journée');
  },

  'Les tâches de demain et sans date ne sont pas montrées': () => {
    const day = widgetAt(at(9), [task('Demain', { due_date: '2026-12-29' }), task('Inbox', { due_date: null })]);
    equal(day.top.length, 0, 'priorités');
  },

  "Les autres tâches avec une heure vont dans l'agenda, dans l'ordre": () => {
    const top = ['A', 'B', 'C'].map((title) => task(title, { is_top3: true, due_time: '08:00' }));
    const day = widgetAt(at(9), [...top, task('Soir', { due_time: '19:00', category_id: 'pro' }), task('Midi', { due_time: '12:00' }), task('Sans heure')]);
    equal([titles(day.timed), day.others], ['Midi, Soir', 3], 'agenda');
    equal(day.timed[1].color, '#3b7ddd', 'couleur');
  },

  "L'heure de Paris, même si la machine est réglée ailleurs": () => {
    const winter = inTimeZone(new Date('2026-12-27T23:30:00Z'), 'Europe/Paris');
    const summer = inTimeZone(new Date('2026-07-01T12:00:00Z'), 'Europe/Paris');
    equal([toISODate(winter), currentTime(winter), currentTime(summer)], [DAY, '00:30', '14:00'], 'heure');
  },

  'Deux jetons sont toujours différents, et leur empreinte ne les contient pas': async () => {
    const [first, second] = [newToken(), newToken()];
    if (first === second) throw new Error('jetons identiques');
    equal(/^qg_[0-9a-f]{48}$/.test(first), true, 'format');
    const hash = await hashToken(first);
    equal([/^[0-9a-f]{64}$/.test(hash), hash.includes(first.slice(3, 20))], [true, false], 'empreinte');
  },

  "L'empreinte est bien du SHA-256": async () => {
    equal(await hashToken('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'empreinte');
  },
};

// Lance les tests et affiche les résultats
const results = await Promise.all(Object.entries(TESTS).map(async ([name, test]) => {
  try {
    await test();
    return { name, ok: true };
  } catch (error) {
    return { name, ok: false, error: error.message };
  }
}));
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
