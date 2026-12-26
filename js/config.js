// Réglages de départ de l'appli. Tu peux modifier ce fichier sans risque.

// Catégories par défaut. Les mots-clés servent à deviner la catégorie d'une tâche :
// « Réviser TOEIC » contient « réviser » → Études.
// Les accents et les majuscules ne comptent pas. Les mots-clés se modifient aussi
// dans l'écran Réglages de l'appli (c'est alors ce réglage qui compte).
// Une fois l'appli connectée, passe par les Réglages : cette liste ne sert plus qu'au
// tout premier démarrage.
export const DEFAULT_CATEGORIES = [
  {
    id: 'pro',
    name: 'Pro',
    color: '#3b7ddd',
    keywords: ['chantier', 'alternance', 'boulot', 'travail', 'réunion', 'entreprise',
      'tuteur', 'client', 'devis', 'planning', 'métré'],
  },
  {
    id: 'etudes',
    name: 'Études',
    color: '#8a63d2',
    keywords: ['réviser', 'révision', 'révisions', 'toeic', 'cours', 'partiel', 'partiels',
      'examen', 'exam', 'td', 'tp', 'exposé', 'mémoire', 'rapport', 'devoir', 'devoirs', 'école'],
  },
  {
    id: 'sport',
    name: 'Sport',
    color: '#e07b39',
    keywords: ['sport', 'salle', 'muscu', 'musculation', 'séance', 'course', 'courir',
      'footing', 'running', 'natation', 'piscine', 'vélo', 'foot', 'gym'],
  },
  {
    id: 'perso',
    name: 'Perso',
    color: '#2f9e8f',
    keywords: ['banque', 'médecin', 'dentiste', 'courses', 'appart', 'impôts', 'caf'],
  },
];

// Catégorie utilisée quand aucun mot-clé ne correspond
export const DEFAULT_CATEGORY_ID = 'perso';

// Durée d'une tâche si rien n'est précisé (en minutes)
export const DEFAULT_DURATION_MIN = 30;

// Réglages de départ (modifiables dans l'écran Réglages)
export const DEFAULT_SETTINGS = {
  review_time: '20:00',      // heure du bilan du soir
  light_mode: false,         // mode léger : bilan réduit à un seul écran
  reminder_minutes: 15,      // rappel de Google Agenda avant une tâche qui a une heure
  timezone: 'Europe/Paris',  // fuseau horaire des événements
  last_review_day: null,     // jour du dernier bilan fait
};

// Noms des priorités, affichés à l'écran
export const PRIORITY_LABELS = {
  low: 'basse',
  medium: 'moyenne',
  urgent: 'urgente',
};

// Ordre de tri : urgente d'abord
export const PRIORITY_RANK = { urgent: 0, medium: 1, low: 2 };

// ---------- Synchronisation (Supabase) ----------

// Adresse du projet et clé publique. Elles sont faites pour être visibles : c'est la
// protection de la base (Row Level Security) qui réserve tes données à ton compte.
// Ne mets JAMAIS ici une clé « secret » ou « service_role ».
export const SUPABASE_URL = 'https://htxcxvpjdemrfqldcray.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_JIbrc1ngNfVdau6iMngNUw_gMC676h7';

// Bibliothèque officielle de Supabase, en version figée. L'empreinte (integrity) fait
// refuser le fichier s'il a été modifié. Pour changer de version, il faut changer
// l'adresse ici ET dans sw.js, et mettre la nouvelle empreinte.
export const SUPABASE_LIBRARY = {
  url: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js',
  integrity: 'sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p',
};
