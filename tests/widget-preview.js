// Aperçu du widget sur le PC : ce fichier imite les quelques outils de Scriptable utilisés par
// scriptable/ma-journee.js, avec de fausses données. L'iPhone peut afficher un peu différemment.

const source = await (await fetch('../scriptable/ma-journee.js')).text();
const AsyncFunction = (async () => {}).constructor;

const today = (hours, minutes = 0) => {
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return date;
};
const event = (title, start, end, calendar, color, notes = null) => ({
  title, startDate: start, endDate: end, isAllDay: false, notes, calendar: { title: calendar, color: { css: color } },
});
const allDay = (title, calendar, color) => ({ ...event(title, today(0), today(23, 59), calendar, color), isAllDay: true });
// Toujours à venir, quelle que soit l'heure du test
const later = (title, calendar, color, notes) => event(title, today(23, 50), today(23, 59), calendar, color, notes);
const item = (title, fields = {}) => ({ title, time: null, color: '#2f9e8f', done: false, ...fields });

const TOP = [
  item('Réviser TOEIC', { time: '21:00' }), item('Appeler la banque'), item('Exporter les relevés', { done: true }),
];
const TASK_NOTE = 'Gérer cette tâche : https://spec82.github.io/mon-qg/';

const CASES = {
  'Une journée normale': {
    events: [
      allDay('Anniversaire de Léa', 'Famille', '#b0b'), later('Chantier Matabiau', 'QG · Pro', '#3b7ddd'),
      later('Bilan du soir', 'QG · Bilan', '#888'), later('Réviser TOEIC', 'QG · Études', '#8a63d2', TASK_NOTE),
    ],
    day: { top: TOP, timed: [item('Séance salle', { time: '18:30', color: '#e07b39' })], others: 4 },
  },
  'Une journée très chargée, avec des titres longs': {
    events: Array.from({ length: 7 }, (_, i) => later(`Réunion de chantier numéro ${i + 1} avec le bureau d'études`, 'QG · Pro', '#3b7ddd')),
    day: { top: [item("Rendre le rapport d'alternance au tuteur de l'école", { time: '14:30' }), ...TOP.slice(1)], timed: [], others: 1 },
  },
  'Rien de prévu': { events: [], day: { top: [], timed: [], others: 0 } },
  'Pas de réseau, déjà utilisé': {
    events: [], saved: { top: TOP, timed: [], others: 2, savedAt: today(14, 5).getTime() },
  },
  'Pas de réseau, première fois': { events: [] },
  'Jeton désactivé, calendrier interdit': { day: { error: 'jeton' }, status: 403 },
  'Widget moyen': { events: [], day: { top: TOP, timed: [], others: 4 }, family: 'medium' },
};

// ---------- Imitation de Scriptable ----------

class Color {
  constructor(hex) { this.css = hex; }

  static dynamic(light, dark) { return { css: `light-dark(${light.css}, ${dark.css})` }; }
}
const Font = {
  systemFont: (size) => `${size}px system-ui`,
  semiboldSystemFont: (size) => `600 ${size}px system-ui`,
};
class Size {
  constructor(width, height) { Object.assign(this, { width, height }); }
}
class DateFormatter {
  string(date) { return date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }); }
}

class Box {
  constructor(className) {
    this.element = document.createElement('div');
    this.element.className = className;
  }

  add(child) { this.element.append(child.element); return child; }

  addText(text) {
    const box = new Box('text');
    if (typeof text !== 'string') throw new Error(`addText attend un texte, reçu : ${text}`);
    box.element.textContent = text;
    return this.add(box);
  }

  addStack() { return this.add(new Box('stack')); }

  addSpacer(length) {
    const box = this.add(new Box(length === undefined ? 'flexible' : 'spacer'));
    if (length !== undefined) box.element.style.flex = `0 0 ${length}px`;
  }

  setPadding(...sides) { this.element.style.padding = sides.map((side) => `${side}px`).join(' '); }

  centerAlignContent() {}

  set backgroundColor(color) { this.element.style.background = color.css; }

  set textColor(color) { this.element.style.color = color.css; }

  set font(font) { this.element.style.font = font; }

  set spacing(length) { this.element.style.gap = `${length}px`; }

  set size({ width, height }) {
    this.element.style.height = `${height}px`;
    this.element.style.width = width ? `${width}px` : '100%';
  }
}

for (const [name, { events, day, saved, status = 200, family = null }] of Object.entries(CASES)) {
  const figure = document.createElement('figure');
  const caption = document.createElement('figcaption');
  caption.textContent = name;
  const show = (widget) => figure.append(widget.element, caption);
  class ListWidget extends Box {
    constructor() { super(`widget ${family ?? ''}`); }

    async presentLarge() { show(this); }
  }
  class Request {
    async loadJSON() {
      if (!day) throw new Error('Pas de réseau');
      this.response = { statusCode: status };
      return day;
    }
  }
  const store = { text: saved ? JSON.stringify(saved) : null };
  const files = {
    documentsDirectory: () => '/documents', joinPath: (...parts) => parts.join('/'),
    fileExists: () => store.text !== null, readString: () => store.text, writeString: (path, text) => { store.text = text; },
  };
  const tools = {
    Color, Font, Size, DateFormatter, ListWidget, Request,
    FileManager: { local: () => files },
    CalendarEvent: { today: async () => { if (!events) throw new Error('Calendrier interdit'); return events; } },
    config: { widgetFamily: family, runsInWidget: family !== null },
    Script: { setWidget: show, complete() {} },
  };
  document.getElementById('previews').append(figure);
  try {
    await new AsyncFunction(...Object.keys(tools), source)(...Object.values(tools));
  } catch (error) {
    figure.textContent = `${name} : ${error.stack}`;
  }
}
document.title = 'Aperçu prêt';
