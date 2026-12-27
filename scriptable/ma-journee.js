// Widget « Ma journée » pour Scriptable (iPhone).
// En haut : les événements du jour, lus dans le calendrier de l'iPhone.
// En bas : tes 3 priorités et le nombre de tâches restantes, lus chez Supabase.
//
// Installation : dans l'appli QG, Réglages → Siri et widget → « Préparer le script », puis
// « Copier le script ». Le jeton est alors déjà rempli. Guide : docs/etape-5-iphone.md.
// Ne mets jamais ton vrai jeton dans le fichier du projet : il est public.

const TOKEN = 'COLLE_TON_JETON_ICI';
const WIDGET_URL = 'https://htxcxvpjdemrfqldcray.supabase.co/functions/v1/widget';
// Un tap sur le widget lance le raccourci « Ouvre QG », qui ouvre l'icône QG.
// Sans ce raccourci, mets plutôt 'https://spec82.github.io/mon-qg/' : l'appli s'ouvre dans Safari.
const TAP_URL = 'shortcuts://run-shortcut?name=Ouvre%20QG';

const MAX_EVENTS = 5;        // lignes d'événements au maximum
const REFRESH_MINUTES = 15;  // iOS décide du moment exact, souvent un peu plus tard
const TIMEOUT_SECONDS = 10;

// Couleurs : la première en mode clair, la seconde en mode sombre
const COLORS = {
  background: Color.dynamic(new Color('#ffffff'), new Color('#1c1c1e')),
  text: Color.dynamic(new Color('#1c1c1e'), new Color('#f2f2f7')),
  muted: Color.dynamic(new Color('#6b6b70'), new Color('#a1a1a8')),
  line: Color.dynamic(new Color('#e5e5ea'), new Color('#3a3a3c')),
  done: Color.dynamic(new Color('#1f7a45'), new Color('#63c58a')),
};

// ---------- Les tâches (Supabase) ----------

const files = FileManager.local();
const savedPath = files.joinPath(files.documentsDirectory(), 'qg-ma-journee.json');

// Demande la journée à Supabase, et la garde pour les moments sans réseau
async function loadDay() {
  const request = new Request(WIDGET_URL);
  request.method = 'POST';
  request.headers = { 'Content-Type': 'application/json' };
  request.body = JSON.stringify({ jeton: TOKEN });
  request.timeoutInterval = TIMEOUT_SECONDS;
  try {
    const day = await request.loadJSON();
    if (request.response.statusCode === 403) return { problem: 'Jeton à renouveler dans les réglages de QG' };
    if (!Array.isArray(day.top)) throw new Error('Réponse incomplète');
    files.writeString(savedPath, JSON.stringify({ ...day, savedAt: Date.now() }));
    return day;
  } catch (error) {
    console.warn(error);
    if (!files.fileExists(savedPath)) return { problem: 'Pas de réseau : tes tâches arrivent bientôt' };
    const saved = JSON.parse(files.readString(savedPath));
    return { ...saved, note: `Hors connexion · vu à ${clock(new Date(saved.savedAt))}` };
  }
}

// ---------- Les événements (calendrier de l'iPhone) ----------

const clock = (date) => `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

// Les tâches sont aussi dans les agendas « QG · … ». Le widget les reçoit déjà de Supabase,
// plus à jour : on les retire ici, avec le rappel du bilan.
function isRealEvent(event) {
  const isTask = (event.notes ?? '').includes('Gérer cette tâche');
  return !isTask && event.calendar.title !== 'QG · Bilan';
}

async function loadEvents() {
  try {
    const now = new Date();
    const events = await CalendarEvent.today();
    return events
      .filter((event) => isRealEvent(event) && (event.isAllDay || event.endDate > now))
      .map((event) => ({
        title: event.title,
        time: event.isAllDay ? null : clock(event.startDate),
        color: event.calendar.color,
      }));
  } catch (error) {
    console.warn(error);
    return null; // Scriptable n'a pas le droit de lire le calendrier
  }
}

// ---------- L'affichage ----------

function addText(parent, text, { size = 15, color = COLORS.text, bold = false } = {}) {
  const element = parent.addText(text);
  element.font = bold ? Font.semiboldSystemFont(size) : Font.systemFont(size);
  element.textColor = color;
  element.lineLimit = 1;
  return element;
}

// Une ligne : un signe (● ○ ✓), l'heure si elle existe, puis le titre
function addLine(widget, { mark, markColor, time, title, faded = false }) {
  const row = widget.addStack();
  row.centerAlignContent();
  row.spacing = 7;
  addText(row, mark, { size: 13, color: markColor });
  if (time) addText(row, time, { color: COLORS.muted });
  addText(row, title, { color: faded ? COLORS.muted : COLORS.text });
  row.addSpacer();
  widget.addSpacer(5);
}

function addHeader(widget) {
  const formatter = new DateFormatter();
  formatter.locale = 'fr_FR';
  formatter.dateFormat = 'EEE d MMM';
  const row = widget.addStack();
  row.centerAlignContent();
  addText(row, 'Ma journée', { size: 18, bold: true });
  row.addSpacer();
  addText(row, formatter.string(new Date()), { size: 14, color: COLORS.muted });
  widget.addSpacer(9);
}

// Les événements et les tâches qui ont une heure, dans l'ordre de la journée
function addAgenda(widget, events, timed) {
  if (events === null) {
    addText(widget, 'Autorise Scriptable à lire le calendrier', { size: 14, color: COLORS.muted });
    widget.addSpacer(5);
  }
  const lines = [...(events ?? []), ...timed].sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));
  if (events && lines.length === 0) {
    addText(widget, "Plus rien dans l'agenda aujourd'hui", { size: 14, color: COLORS.muted });
    widget.addSpacer(5);
  }
  const shown = lines.length > MAX_EVENTS ? lines.slice(0, MAX_EVENTS - 1) : lines;
  for (const { title, time, color } of shown) {
    const markColor = typeof color === 'string' ? new Color(color) : (color ?? COLORS.muted);
    addLine(widget, { mark: '●', markColor, time, title });
  }
  if (shown.length < lines.length) {
    addText(widget, `+ ${lines.length - shown.length} autres dans l'agenda`, { size: 13, color: COLORS.muted });
    widget.addSpacer(5);
  }
}

function addSeparator(widget) {
  widget.addSpacer(4);
  const line = widget.addStack();
  line.size = new Size(0, 1);
  line.backgroundColor = COLORS.line;
  line.addSpacer();
  widget.addSpacer(9);
}

function addTasks(widget, { top, others, problem }, { withTitle }) {
  if (problem) {
    addText(widget, problem, { size: 14, color: COLORS.muted });
    return;
  }
  if (top.length === 0) {
    addText(widget, "Aucune tâche aujourd'hui", { size: 14, color: COLORS.muted });
    return;
  }
  if (withTitle) {
    addText(widget, top.length === 3 ? 'Mes 3 priorités' : 'Mes priorités', { size: 13, color: COLORS.muted });
    widget.addSpacer(6);
  }
  for (const task of top) {
    addLine(widget, {
      mark: task.done ? '✓' : '○',
      markColor: task.done ? COLORS.done : COLORS.muted,
      time: task.time,
      title: task.title,
      faded: task.done,
    });
  }
  if (others > 0) {
    addText(widget, `+ ${others} ${others > 1 ? 'autres tâches' : 'autre tâche'}`, { size: 13, color: COLORS.muted });
  }
}

async function buildWidget() {
  const [day, events] = await Promise.all([loadDay(), loadEvents()]);
  const widget = new ListWidget();
  widget.backgroundColor = COLORS.background;
  widget.setPadding(16, 16, 14, 16);
  widget.url = TAP_URL;
  widget.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);

  addHeader(widget);
  // Widget moyen : pas la place pour l'agenda, seulement les priorités
  const isLarge = config.widgetFamily !== 'medium';
  if (isLarge) {
    addAgenda(widget, events, day.timed ?? []);
    addSeparator(widget);
  }
  addTasks(widget, day, { withTitle: isLarge });
  widget.addSpacer();
  if (day.note) addText(widget, day.note, { size: 11, color: COLORS.muted });
  return widget;
}

const widget = await buildWidget();
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentLarge(); // lancé depuis Scriptable : aperçu
Script.complete();
