// Réglages de départ de l'appli. Tu peux modifier ce fichier sans risque.

// Catégories par défaut. Les mots-clés servent à deviner la catégorie d'une tâche :
// « Réviser TOEIC » contient « réviser » → Études.
// Les accents et les majuscules ne comptent pas. Les mots-clés se modifient aussi
// dans l'écran Réglages de l'appli (c'est alors ce réglage qui compte).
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

// Noms des priorités, affichés à l'écran
export const PRIORITY_LABELS = {
  low: 'basse',
  medium: 'moyenne',
  urgent: 'urgente',
};

// Ordre de tri : urgente d'abord
export const PRIORITY_RANK = { urgent: 0, medium: 1, low: 2 };
