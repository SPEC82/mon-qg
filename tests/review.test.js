// Tests du bilan du soir. Pour les lancer : ouvre /tests/review-tests.html sur le serveur local.
// Tout se passe en mémoire : tes vraies tâches ne sont jamais touchées.

import { createStore } from '../js/store.js';
import * as review from '../js/review.js';

// Le bilan testé : celui du samedi 26 décembre 2026
const DAY = '2026-12-26';
const TOMORROW = '2026-12-27';
const EVENING = new Date(2026, 11, 26, 20, 30);
const NIGHT = new Date(2026, 11, 27, 0, 30);
const at = (hours, minutes = 0, day = 26) => new Date(2026, 11, day, hours, minutes);

function newStore() {
  const map = new Map();
  return createStore({ getItem: (key) => map.get(key) ?? null, setItem: (key, value) => { map.set(key, value); } });
}

// Ajoute une tâche avec n'importe quels champs
function add(store, title, fields = {}) {
  const { id } = store.addTask({ title, due_date: DAY, ...fields });
  store.updateTask(id, fields);
  return id;
}

const titles = (tasks) => tasks.map((task) => task.title).join(', ');

function equal(actual, expected, what) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${what} : attendu « ${JSON.stringify(expected)} », obtenu « ${JSON.stringify(actual)} »`);
  }
}

const TESTS = {
  "Le bilan est proposé à partir de l'heure réglée, jusqu'à 4 h": () => {
    const settings = { review_time: '20:00', last_review_day: null };
    const due = [at(8), at(19, 59), at(20), at(23, 59), at(0, 30, 27), at(3, 59, 27), at(4, 0, 27)]
      .map((now) => review.isReviewTime(settings, now));
    equal(due, [false, false, true, true, true, true, false], 'proposé');
  },

  "Un bilan réglé à 0 h 30 n'est pas proposé toute la journée": () => {
    const settings = { review_time: '00:30', last_review_day: null };
    equal([at(15), at(23), at(0, 10, 27), at(0, 30, 27)].map((now) => review.isReviewTime(settings, now)),
      [false, false, false, true], 'proposé');
  },

  "Une fois fait, il n'est plus proposé avant le lendemain soir": () => {
    const settings = { review_time: '20:00', last_review_day: DAY };
    equal([at(21), at(1, 0, 27), at(15, 0, 27), at(20, 0, 27)].map((now) => review.isReviewTime(settings, now)),
      [false, false, false, true], 'proposé');
  },

  "Pas de bilan en avance le matin": () => {
    const settings = { review_time: '20:00', last_review_day: null };
    equal([at(8), at(12), at(18)].map((now) => review.isReviewPossible(settings, now)), [false, true, true], 'possible');
  },

  'Sans rien toucher, tout passe à demain et le report est compté': () => {
    const store = newStore();
    const id = add(store, 'A', { postpone_count: 1 });
    const later = add(store, 'Plus tard', { due_date: '2026-12-30' });
    const inbox = add(store, 'Sans date', { due_date: null });
    review.finishReview(store, { now: EVENING });
    equal([store.getTask(id).due_date, store.getTask(id).postpone_count], [TOMORROW, 2], 'tâche du jour');
    equal([store.getTask(later).due_date, store.getTask(inbox).due_date], ['2026-12-30', null], 'autres tâches');
    equal(store.getSettings().last_review_day, DAY, 'bilan enregistré');
  },

  "Le lendemain matin, le report n'est pas compté deux fois": () => {
    const store = newStore();
    const id = add(store, 'A');
    review.finishReview(store, { now: EVENING });
    store.rollOverTasks(TOMORROW);
    equal([store.getTask(id).due_date, store.getTask(id).postpone_count], [TOMORROW, 1], 'tâche');
  },

  'La question arrive au 3e report, pas avant': () => {
    equal([0, 2, 3, 5].map((count) => review.needsQuestion({ postpone_count: count })), [false, false, true, true], 'question');
  },

  'Inbox, garder, planifier, abandonner': () => {
    const store = newStore();
    const ids = Object.fromEntries(['inbox', 'keep', 'schedule', 'drop']
      .map((choice) => [choice, add(store, choice, { postpone_count: 4, due_time: '18:00' })]));
    review.finishReview(store, {
      now: EVENING,
      decisions: new Map([
        [ids.inbox, { choice: 'inbox' }],
        [ids.keep, { choice: 'keep' }],
        [ids.schedule, { choice: 'schedule', date: '2027-01-05' }],
        [ids.drop, { choice: 'drop' }],
      ]),
    });
    const after = (id) => {
      const task = store.getTask(id);
      return task ? [task.due_date, task.due_time, task.postpone_count] : 'supprimée';
    };
    equal(after(ids.inbox), [null, null, 0], 'inbox');
    equal(after(ids.keep), [TOMORROW, '18:00', 0], 'garder');
    equal(after(ids.schedule), ['2027-01-05', '18:00', 0], 'planifier');
    equal(after(ids.drop), 'supprimée', 'abandonner');
  },

  'Demain : les plus importantes en premier, selon les choix faits': () => {
    const store = newStore();
    add(store, 'Basse', { priority: 'low' });
    add(store, 'Moyenne');
    add(store, 'Urgente demain', { priority: 'urgent', due_date: TOMORROW });
    const gone = add(store, 'Vers Inbox', { priority: 'urgent' });
    add(store, 'Dans 4 jours', { priority: 'urgent', due_date: '2026-12-30' });
    const done = add(store, 'Faite', { priority: 'urgent' });
    store.toggleDone(done);
    const list = review.getTomorrowTasks(store.getTasks(), new Map([[gone, { choice: 'inbox' }]]), review.reviewDays(EVENING));
    equal(titles(list), 'Urgente demain, Moyenne, Basse', 'ordre');
  },

  'Les priorités choisies remplacent celles de la veille': () => {
    const store = newStore();
    const old = add(store, 'Ancienne', { is_top3: true });
    const picked = add(store, 'Choisie');
    const inbox = add(store, "Prise dans l'Inbox", { due_date: null });
    review.finishReview(store, { now: EVENING, topIds: new Set([picked, inbox]) });
    equal([old, picked, inbox].map((id) => [store.getTask(id).is_top3, store.getTask(id).due_date]),
      [[false, TOMORROW], [true, TOMORROW], [true, TOMORROW]], 'priorités');
  },

  'Bilan fait à 0 h 30 : il compte pour la veille et voit toute la journée': () => {
    const store = newStore();
    const id = add(store, 'A');
    const done = add(store, 'Faite');
    store.updateTask(done, { status: 'done', done_at: at(22).toISOString() });
    const { day, nextDay } = review.reviewDays(NIGHT);
    equal([day, nextDay], [DAY, TOMORROW], 'jours');
    store.rollOverTasks(day); // ce que fait l'appli après minuit
    equal(titles(review.getRemainingTasks(store.getTasks(), day)), 'A', 'reste');
    equal(titles(review.getDoneTasks(store.getTasks(), day)), 'Faite', 'fait');
    review.finishReview(store, { now: NIGHT });
    equal([store.getTask(id).due_date, store.getSettings().last_review_day], [TOMORROW, DAY], 'après');
  },

  "Les tâches faites hier n'apparaissent pas ce soir": () => {
    const store = newStore();
    const id = add(store, 'Hier');
    store.updateTask(id, { status: 'done', done_at: at(21, 0, 25).toISOString() });
    equal(review.getDoneTasks(store.getTasks(), DAY).length, 0, 'fait');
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
