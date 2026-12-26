// Tests de la synchronisation. Pour les lancer : ouvre /tests/sync-tests.html sur le serveur local.
// On simule deux appareils (iPhone et PC) et une fausse base en mémoire, qui suit la même
// règle que supabase/etape-2-tables.sql. Tes vraies données ne sont jamais touchées.

import { createStore } from '../js/store.js';
import { syncAll } from '../js/sync.js';
import { fromDatabase, toDatabase } from '../js/supabase.js';
import { todayISO, toISODate, addDays } from '../js/dates.js';

const today = todayISO();
const daysAgo = (count) => toISODate(addDays(new Date(), -count));
const wait = (ms = 3) => new Promise((resolve) => { setTimeout(resolve, ms); });

// Mémoire à part, à la place de localStorage
function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial).map(([key, value]) => [key, JSON.stringify(value)]));
  return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => { map.set(key, value); } };
}

// Fausse base : garde la version la plus récente, et date chaque arrivée
function fakeDatabase() {
  const tables = { settings: new Map(), tasks: new Map(), categories: new Map() };
  let clock = 0;
  return {
    offline: false,
    sent: 0,
    tables,
    async fetchChanges(table, cursor) {
      if (this.offline) throw new Error('Pas de réseau');
      const rows = [...tables[table].values()].filter((row) => !cursor || row.synced_at > cursor);
      const last = rows.map((row) => row.synced_at).sort().at(-1) ?? cursor;
      return { rows: rows.map((row) => fromDatabase(table, row)), cursor: last };
    },
    async sendRows(table, rows) {
      if (this.offline) throw new Error('Pas de réseau');
      this.sent += rows.length;
      for (const row of rows) {
        const existing = tables[table].get(row.id);
        if (existing && row.updated_at < existing.updated_at) continue;
        clock += 1;
        tables[table].set(row.id, { ...toDatabase(table, row), synced_at: String(clock).padStart(6, '0') });
      }
    },
  };
}

function setup() {
  const database = fakeDatabase();
  const phone = createStore(fakeStorage());
  const pc = createStore(fakeStorage());
  return { database, phone, pc, sync: (device) => syncAll(database, device, 'user-1') };
}

const titles = (device) => device.getTasks().map((task) => task.title).sort().join(', ');

function equal(actual, expected, what) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${what} : attendu « ${JSON.stringify(expected)} », obtenu « ${JSON.stringify(actual)} »`);
  }
}

const TESTS = {
  "Une tâche ajoutée sur le PC apparaît sur l'iPhone": async () => {
    const { phone, pc, sync } = setup();
    pc.addTask({ title: 'Réviser TOEIC', due_date: today, due_time: '18:00', category_id: 'etudes' });
    await sync(pc);
    equal(await sync(phone), true, 'changement signalé');
    const [task] = phone.getTasks();
    equal([task.title, task.due_date, task.due_time, task.category_id], ['Réviser TOEIC', today, '18:00', 'etudes'], 'tâche');
  },

  'Première connexion : les tâches des deux appareils sont réunies': async () => {
    const { phone, pc, sync } = setup();
    phone.addTask({ title: 'A' });
    pc.addTask({ title: 'B' });
    await sync(phone); await sync(pc); await sync(phone);
    equal([titles(phone), titles(pc)], ['A, B', 'A, B'], 'tâches');
  },

  "Les tâches de l'étape 1 (ancien format) sont envoyées": async () => {
    const { database, pc, sync } = setup();
    const old = pc.addTask({ title: 'Ancienne' });
    const saved = { ...old };
    delete saved.deleted_at;
    const phone = createStore(fakeStorage({ 'qg.tasks': [saved] }));
    await sync(phone);
    equal(database.tables.tasks.get(old.id)?.title, 'Ancienne', 'tâche en base');
  },

  'Cocher sur un appareil coche sur l\'autre': async () => {
    const { phone, pc, sync } = setup();
    const { id } = pc.addTask({ title: 'A' });
    await sync(pc); await sync(phone); await wait();
    phone.toggleDone(id);
    await sync(phone); await sync(pc);
    equal(pc.getTask(id).status, 'done', 'statut');
  },

  'Supprimer sur un appareil supprime sur l\'autre': async () => {
    const { phone, pc, sync } = setup();
    const { id } = pc.addTask({ title: 'A' });
    await sync(pc); await sync(phone); await wait();
    phone.removeTask(id);
    equal(titles(phone), '', 'disparaît tout de suite');
    await sync(phone); await sync(pc); await sync(phone);
    equal([titles(phone), titles(pc)], ['', ''], 'tâches');
  },

  'Sans réseau : rien n\'est perdu, tout part au retour': async () => {
    const { database, phone, pc, sync } = setup();
    await sync(phone);
    database.offline = true;
    phone.addTask({ title: 'Sur le chantier' });
    await sync(phone).catch(() => {});
    equal([phone.countPending(), titles(phone)], [1, 'Sur le chantier'], 'en attente');
    database.offline = false;
    await sync(phone); await sync(pc);
    equal([phone.countPending(), titles(pc)], [0, 'Sur le chantier'], 'après retour');
  },

  'Même tâche modifiée des deux côtés : la plus récente gagne': async () => {
    const { phone, pc, sync } = setup();
    const { id } = pc.addTask({ title: 'A' });
    await sync(pc); await sync(phone); await wait();
    phone.updateTask(id, { title: 'Version ancienne' }); await wait();
    pc.updateTask(id, { title: 'Version récente' });
    await sync(pc); await sync(phone); await sync(pc);
    equal([titles(phone), titles(pc)], ['Version récente', 'Version récente'], 'titres');
  },

  'Le report du matin ne décoche pas une tâche faite ailleurs': async () => {
    const { phone, pc, sync } = setup();
    const { id } = pc.addTask({ title: 'A', due_date: daysAgo(2) });
    await sync(pc); await sync(phone); await wait();
    pc.toggleDone(id);
    await sync(pc); await wait();
    phone.rollOverTasks(today); // l'iPhone ne sait pas encore que c'est fait
    equal(phone.getTask(id).postpone_count, 2, 'reports comptés');
    await sync(phone);
    equal(phone.getTask(id).status, 'done', 'statut');
  },

  'Le report compte pareil sur les deux appareils': async () => {
    const { phone, pc, sync } = setup();
    const { id } = pc.addTask({ title: 'A', due_date: daysAgo(3) });
    pc.rollOverTasks(today);
    await sync(pc); await sync(phone);
    phone.rollOverTasks(today);
    equal([phone, pc].map((d) => [d.getTask(id).due_date, d.getTask(id).postpone_count]), [[today, 3], [today, 3]], 'report');
  },

  'Une modification pendant l\'envoi reste à envoyer': async () => {
    const { database, phone, sync } = setup();
    const { id } = phone.addTask({ title: 'Avant' });
    const send = database.sendRows.bind(database);
    database.sendRows = async (table, rows) => {
      await send(table, rows);
      if (table === 'tasks') { await wait(); phone.updateTask(id, { title: 'Après' }); }
    };
    await sync(phone);
    equal(phone.countPending(), 1, 'en attente');
    database.sendRows = send;
    await sync(phone);
    equal(database.tables.tasks.get(id).title, 'Après', 'titre en base');
  },

  'Les mots-clés modifiés gagnent sur ceux par défaut': async () => {
    const { phone, pc, sync } = setup();
    phone.updateCategory('sport', { keywords: ['escalade'] });
    await sync(phone); await sync(pc); await sync(phone);
    equal([phone, pc].map((d) => d.getCategory('sport').keywords), [['escalade'], ['escalade']], 'mots-clés');
    equal(pc.getCategories().map((c) => c.id), ['pro', 'etudes', 'sport', 'perso'], 'ordre');
  },

  "Les réglages et le bilan fait passent d'un appareil à l'autre": async () => {
    const { phone, pc, sync } = setup();
    phone.updateSettings({ review_time: '21:15', light_mode: true, last_review_day: today });
    await sync(phone); await sync(pc); await sync(phone);
    const read = ({ review_time, light_mode, last_review_day }) => [review_time, light_mode, last_review_day];
    equal([phone, pc].map((d) => read(d.getSettings())), [['21:15', true, today], ['21:15', true, today]], 'réglages');
  },

  "Un nouvel appareil n'écrase pas les réglages déjà faits": async () => {
    const { database, phone, sync } = setup();
    phone.updateSettings({ review_time: '21:15' });
    await sync(phone); await wait();
    await sync(createStore(fakeStorage()));
    equal(database.tables.settings.get('main').review_time, '21:15', 'heure en base');
  },

  'Sans changement, rien n\'est renvoyé': async () => {
    const { database, phone, sync } = setup();
    phone.addTask({ title: 'A' });
    await sync(phone);
    const before = database.sent;
    equal(await sync(phone), false, 'pas de changement');
    equal(database.sent, before, 'lignes envoyées');
  },
};

// Lance les tests et affiche les résultats
const results = [];
for (const [name, test] of Object.entries(TESTS)) {
  try {
    await test();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error: error.message });
  }
}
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
