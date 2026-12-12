# Mon QG — appli perso d'organisation

Ce fichier est lu par Claude Code au début de chaque session. Il décrit le projet, les règles à respecter et le plan de construction.

## Qui je suis

- Sacha, étudiant ingénieur BTP en alternance : journées sur chantier, trajets quotidiens, peu de temps libre. Débutant en code.
- J'ai un PC Windows et un iPhone. Pas de Mac.
- Une fois l'appli construite, je veux pouvoir la comprendre, la modifier et la faire tourner seul, sans Claude.
- **Ma crainte principale : manquer de discipline.** Si l'appli demande trop de choses à remplir chaque jour, je vais l'abandonner. Chaque fonction doit être pensée pour ça.

## Objectif

Centraliser toute mon organisation perso dans une seule appli à moi, gratuite, utilisable sur iPhone (icône et widgets sur l'écran d'accueil) et sur PC (navigateur). Elle remplace mes anciens outils d'organisation : je pars de zéro, sans reprise de données.

Google Agenda est le calendrier central : c'est lui qui affiche mes événements et qui m'envoie les rappels. L'appli gère mes tâches, mes habitudes, mes séances de sport et mes courses, et écrit dans Google Agenda tout ce qui a une date.

## Principes adaptés à mon profil (prioritaires sur tout le reste)

Ce qui m'a fait décrocher de mes anciennes organisations : **trop de choses à remplir**, **j'oublie d'ouvrir l'appli**, **la culpabilité quand je rate**. L'appli doit régler ces trois problèmes.

1. **Budget temps : 10 minutes par jour au maximum**, tout compris. Un réglage « Mode léger » ramène à 5 minutes (bilan réduit au strict minimum). Si une fonction risque de dépasser ce budget, elle est optionnelle et désactivée par défaut.
2. **Un seul champ obligatoire : le titre.** Tout le reste est deviné ou mis par défaut : date, heure, priorité (moyenne par défaut), catégorie (devinée par mots-clés, « Perso » par défaut). Je peux corriger, je n'ai jamais à remplir.
3. **Capture en 3 secondes, sans ouvrir l'appli** : à la voix avec Siri (y compris en voiture, mains libres), depuis un widget de l'écran d'accueil, ou dans le champ rapide de l'appli. J'alimente l'appli au fil de la journée.
4. **L'appli vient à moi** : ma to-do du jour est visible sur l'écran d'accueil sans ouvrir l'appli, et une notification me rappelle le bilan du soir.
5. **Un seul rendez-vous quotidien : le bilan du soir** (5 minutes visées, 10 au maximum). Heure réglable, 20 h par défaut ; je l'ajusterai après une semaine d'essai. Le matin, aucune action n'est demandée : je regarde juste le widget.
6. **Zéro culpabilité** :
   - pas de rouge, pas de liste « en retard » qui s'accumule ;
   - une tâche non faite est reportée automatiquement au lendemain, sans message ;
   - après 3 reports, une seule question au bilan : « Garder, planifier ou abandonner ? » ;
   - les habitudes ont un objectif par semaine (ex. sport 3 fois), jamais une série quotidienne qui se casse ;
   - le bilan commence par ce que j'ai fait, pas par ce que j'ai raté.
7. **Peu d'informations à l'écran** : la vue du jour montre mes 3 priorités ; le reste est replié.

## Contraintes non négociables

1. **Coût de fonctionnement : 0 €.** Uniquement des offres gratuites.
2. **Appli web installable (PWA)** : manifest, icône, ajout à l'écran d'accueil de l'iPhone depuis Safari. Pas d'appli native, pas d'App Store. Une PWA ne peut pas créer de widget iOS : les widgets passent par Scriptable et Raccourcis (voir plus bas).
3. **Pas de serveur de notifications** : les rappels sont les notifications de Google Agenda.
4. **Code simple** : HTML, CSS et JavaScript sans framework et sans étape de build (modules ES). Bibliothèques chargées depuis un CDN, avec une version figée. Commentaires en français.
5. **Aucun secret côté navigateur** : seulement l'URL du projet Supabase et sa clé publique (anon). Le secret Google et le jeton d'actualisation Google restent côté Supabase.
6. **Interface en français**, pensée d'abord pour l'iPhone : utilisable à une main, gros boutons, lisible.
7. **Aucun autre outil d'organisation** : n'utilise ni ne propose de connecter d'autre appli de notes ou de tâches. Tout passe par l'appli et Google Agenda.

## Écran d'accueil iPhone

Une page d'écran d'accueil dédiée, organisée ainsi (de haut en bas) :

| Zone | Contenu | Outil |
| --- | --- | --- |
| Haut, grand widget | **Ma journée** : événements du jour et mes 3 tâches prioritaires, dans un seul widget | Scriptable (lit l'agenda iOS et mes tâches) |
| Milieu gauche | **Événements à venir filtrés par catégorie** (ex. seulement Pro, ou seulement Sport) | Widget Calendrier d'iOS, réglé sur les agendas choisis |
| Milieu droite | **Capture rapide** : boutons « + Tâche » et « + Événement » | Widget Raccourcis |
| Bas gauche | **Gmail** | Widget Gmail |
| Bas droite | **Icône de l'appli QG** : gestion complète de la to-do (échéances, priorités, catégories) et bilan du soir | PWA |

Pour que le widget Calendrier d'iOS affiche mes agendas Google, ajouter mon compte Google dans Réglages > Calendrier > Comptes sur l'iPhone.

## Pile technique

| Rôle | Outil | Pourquoi |
| --- | --- | --- |
| Hébergement | GitHub Pages (dépôt public) | Gratuit, mise en ligne par `git push`. Aucun secret dans le dépôt. |
| Données et connexion | Supabase, offre gratuite | Base Postgres, connexion avec Google, synchro iPhone ↔ PC |
| Logique serveur | Supabase Edge Functions | Appels à Google Agenda, capture depuis Siri, données des widgets (vérifier à l'étape 0 qu'elles sont incluses dans l'offre gratuite) |
| Calendrier et rappels | API Google Calendar | Rappels à l'heure près |
| Capture vocale et boutons | Raccourcis iOS (gratuit, intégré) | « Dis Siri, ajoute à QG… » et widget de boutons |
| Widget « Ma journée » | Scriptable (appli iOS gratuite) | Widget en JavaScript qui affiche mes données |
| Versions et sauvegarde du code | Git (installé sur mon PC) et GitHub | Revenir à une version précédente si besoin |

### Points d'attention connus

- **Supabase gratuit** : un projet sans activité pendant une semaine est mis en pause. Les données sont conservées. Avec un usage quotidien, ça ne doit pas arriver ; sinon, relancer le projet depuis le tableau de bord Supabase.
- **Google Cloud, mode personnel** : le projet Google Cloud (`personal-mode-app`) est en mode « Personal » : seul mon compte Google peut se connecter, l'autorisation n'expire pas au bout de 7 jours, pas d'écran d'avertissement ni de vérification. Ne pas chercher à passer en « Test » ou « Production » (le mode personnel est définitif ; pour partager l'appli un jour, il faudrait un autre projet).
- **Ne pas utiliser l'API Google Tasks** : elle ne permet ni de lire ni d'écrire l'heure d'échéance d'une tâche. Les tâches avec échéance deviennent des événements dans mes agendas Google « QG ».
- **Connexion** : Supabase Auth avec Google, scope agenda, paramètres `access_type=offline` et `prompt=consent` pour obtenir le `provider_refresh_token`. Le stocker dans une table qu'aucun navigateur ne peut lire ; seules les Edge Functions y accèdent.
- **Raccourcis et Scriptable** ne peuvent pas utiliser ma connexion Google : ils appellent des Edge Functions dédiées (`capture`, `widget`) avec un **jeton personnel** que je génère dans les réglages de l'appli. Ce jeton ne permet que d'ajouter une tâche et de lire la journée ; je peux le révoquer et en créer un nouveau.
- **Windows** : je travaille sur un PC Windows avec Git installé. Donne les commandes pour PowerShell, ou utilise Git Bash quand c'est plus simple, et dis-moi toujours dans quelle fenêtre les lancer.

## Fonctions de la V1, dans cet ordre

### 1. Capture rapide

- **Champ rapide dans l'appli**, toujours visible en haut, une ligne en français : « Réviser TOEIC vendredi 18h », « Appeler la banque demain », « Rendre rapport le 12/12 14h30 urgent ».
- Reconnaître : aujourd'hui, demain, après-demain, les jours de la semaine (prochaine occurrence), « le JJ/MM », « 18h », « 18h30 », « urgent » ou « ! » pour la priorité urgente, et la catégorie par mots-clés (liste modifiable dans les réglages).
- Afficher en une ligne ce qui a été compris (« Vendredi 18:00 · Études · moyenne ») ; valider en un tap, corriger si besoin.
- **Raccourci « Ajouter à QG »** : dictée (ou saisie) puis envoi à l'Edge Function `capture`, qui applique la même analyse. Utilisable avec « Dis Siri, ajoute à QG » et depuis le widget Raccourcis. Réponse parlée courte : « Ajouté : réviser TOEIC, vendredi 18 h ».
- Sans date reconnue : la tâche va dans l'Inbox, rien d'autre à faire.

### 2. To-do du jour et bilan du soir

- Vues : **Aujourd'hui** (3 priorités en haut, le reste replié), **7 prochains jours**, **Inbox** (sans date), **Fait** (30 derniers jours).
- Une tâche : titre, note, date, heure, durée (30 min par défaut), priorité (basse, moyenne, urgente), catégorie, statut (à faire ou fait). Seul le titre est obligatoire.
- Cocher une tâche en un tap. Report automatique à minuit des tâches non faites, en comptant les reports.
- **Bilan du soir, guidé, 3 écrans au maximum** :
  1. « Aujourd'hui tu as fait… » puis cocher ce qui a été fait.
  2. Ce qui reste : tout est reporté à demain par défaut ; je peux en retirer en un tap. Les tâches reportées 3 fois posent la question « Garder, planifier ou abandonner ? ».
  3. Les 3 priorités de demain, pré-choisies par l'appli (échéance proche, puis urgence) ; je valide ou j'échange.
- Rappel du bilan : événement récurrent dans Google Agenda à l'heure choisie, avec notification, et lien qui ouvre directement le bilan dans l'appli.
- **Mode léger** (réglage) : le bilan se réduit à l'écran 1, le reste est automatique.

### 3. Catégories et synchro Google Agenda

- Catégories par défaut : **Pro** (chantier, alternance), **Études**, **Sport**, **Perso**. Liste modifiable (nom, couleur, mots-clés).
- Chaque catégorie a son agenda Google, créé automatiquement : « QG · Pro », « QG · Études », « QG · Sport », « QG · Perso ». C'est ce qui permet de filtrer par catégorie dans les widgets et dans Google Agenda.
- Tâche avec date et heure : événement de la durée prévue dans l'agenda de sa catégorie, notification X minutes avant (réglage, 15 min par défaut).
- Tâche avec date sans heure : événement « toute la journée », notification la veille à 20 h (240 minutes avant le début de la journée).
- Tâche modifiée : événement mis à jour. Tâche faite ou supprimée : événement supprimé.
- « + Événement » (rendez-vous, pas une tâche) : crée directement un événement dans l'agenda de la catégorie.
- Si Google ne répond pas : la tâche est enregistrée quand même, marquée « à synchroniser », et l'appli réessaie toute seule.

### 4. Widgets de l'écran d'accueil

- **Script Scriptable « Ma journée »** (grand widget) : événements du jour lus dans l'agenda iOS, puis mes 3 tâches prioritaires et le nombre de tâches restantes, lus via l'Edge Function `widget`. Un tap ouvre l'appli sur la vue Aujourd'hui. Fournir le script prêt à copier et la marche à suivre pour l'installer.
- **Widget Raccourcis** : boutons « + Tâche » et « + Événement ». Fournir la marche à suivre pas à pas pour créer les raccourcis dans l'appli Raccourcis.
- Le widget Calendrier d'iOS (filtré par catégorie) et le widget Gmail se règlent sans code : donner seulement la marche à suivre.

### 5. Habitudes

- 3 habitudes au maximum au départ, chacune avec un **objectif par semaine** (ex. sport 3 fois, anglais 4 fois).
- Cocher en un tap dans l'appli ou pendant le bilan du soir. Vue de la semaine : « 2 sur 3 », sans série qui se casse.

### 6. Séances de sport

Planifier une séance (type, date, heure, durée, note) : elle crée un événement dans « QG · Sport » et compte pour l'habitude sport une fois cochée. Historique des séances faites.

### 7. Courses

Catalogue d'articles rangés par rayon. Je coche ce qui est « à acheter » ; en magasin, une vue rangée par rayon où je décoche au fur et à mesure. Ajout possible par Siri (« ajoute du lait aux courses »).

### 8. Démarrage rapide

Pour remplir l'appli le premier jour sans saisie fastidieuse : un écran où je colle une liste (une ligne par élément) de tâches, d'articles de courses ou d'habitudes. Chaque ligne passe par la même analyse que le champ rapide, avec un aperçu avant de valider.

### Plus tard, pas dans la V1

Revue du dimanche guidée, projets, recettes, suivi des dépenses, plan d'investissement, boîte à idées, transformer un mail Gmail en tâche.

## Données (Supabase)

Toutes les tables ont une colonne `user_id` (uuid, `auth.uid()`) et la Row Level Security activée : chaque ligne n'est visible et modifiable que par moi.

- `categories` : id, user_id, name, color, keywords (text[]), gcal_calendar_id, sort_order
- `tasks` : id, user_id, title, notes, due_date (date), due_time (time, peut être vide), duration_min (défaut 30), priority (`low` | `medium` | `urgent`, défaut `medium`), category_id, status (`todo` | `done`), is_top3 (booléen, choisi au bilan), postpone_count (défaut 0), done_at, gcal_event_id, sync_state (`ok` | `pending` | `error`), source (`app` | `siri` | `widget` | `paste`), created_at, updated_at
- `habits` : id, user_id, name, weekly_target, active, sort_order, created_at
- `habit_logs` : habit_id, user_id, day (date) ; clé primaire (habit_id, day)
- `workouts` : id, user_id, kind, date, start_time, duration_min, notes, done, gcal_event_id, sync_state
- `shopping_items` : id, user_id, name, aisle, to_buy, sort_order
- `settings` : user_id, review_time (défaut 20:00), light_mode (défaut faux), reminder_minutes (défaut 15), timezone (défaut `Europe/Paris`), review_gcal_event_id
- `personal_tokens` : id, user_id, token_hash, label, created_at, revoked_at. Jamais le jeton en clair en base.
- `google_tokens` : user_id, refresh_token. Aucun accès depuis le navigateur ; seules les Edge Functions la lisent.

## Plan de construction

Une étape à la fois. Chaque étape est mise en ligne sur GitHub Pages et testée sur l'iPhone avant de passer à la suivante.

0. **Comptes gratuits** : GitHub, Supabase, Google Cloud (projet, API Google Calendar activée, identifiant OAuth de type « Application Web »). Guide-moi clic par clic. Vérifie aussi que Git fonctionne sur mon PC (`git --version`) et configure mon nom et mon e-mail dans Git.
1. **Squelette PWA, champ rapide et to-do en local**, sans compte : manifest, icône, analyse de la phrase en français, vue Aujourd'hui. Terminé quand je l'utilise une journée sur mon iPhone.
2. **Supabase** : connexion avec Google, tables, Row Level Security, synchro. Terminé quand une tâche ajoutée sur le PC apparaît sur l'iPhone.
3. **Bilan du soir et report automatique.** Terminé quand je fais 3 bilans de suite en moins de 10 minutes chacun.
4. **Catégories et Google Agenda** : agendas « QG · … », synchro des tâches, rappel du bilan. Terminé quand je reçois sur l'iPhone le rappel d'une tâche créée dans l'appli.
5. **Capture et widgets** : Edge Functions `capture` et `widget`, jeton personnel, raccourci Siri, script Scriptable. Terminé quand j'ajoute une tâche à la voix et qu'elle apparaît dans le widget.
6. **Habitudes, sport, courses.**
7. **Démarrage rapide** : écran « coller une liste ».
8. **Sauvegarde** : bouton « Exporter mes données » (JSON et CSV), pour ne jamais dépendre d'un seul service.

## Règles de travail pour Claude Code

- Je suis débutant : explique chaque étape en français simple et dis-moi quoi tester, et comment, sur le PC et sur l'iPhone.
- Une étape à la fois. Ne passe à la suivante qu'après mon accord.
- **Avant d'ajouter une fonction, vérifie qu'elle respecte les principes adaptés à mon profil.** Si elle ajoute une saisie quotidienne, propose-la en option désactivée par défaut.
- Avant d'ajouter une bibliothèque ou un service, demande-moi et précise s'il est gratuit.
- Code lisible : petits fichiers, noms de variables en anglais, commentaires en français.
- Ne mets jamais de secret (clé de service Supabase, secret Google, jeton personnel) dans le dépôt ni dans un fichier envoyé au navigateur.
- Tiens à jour un fichier `NOTES.md` : ce qui est fait, comment lancer et mettre en ligne l'appli, et comment réparer les pannes courantes (projet Supabase en pause, autorisation Google expirée, jeton personnel à renouveler).
- À la fin de chaque étape, explique-moi en 5 lignes à quoi sert chaque fichier créé, pour que je puisse modifier l'appli seul plus tard.

## V1 terminée quand

- J'ajoute une tâche à la voix ou en une ligne, elle apparaît sur le PC et dans le widget, et je reçois le rappel de Google Agenda à l'heure prévue.
- Je fais mon bilan du soir en moins de 10 minutes, deux semaines de suite.
- Mes habitudes, mes séances et mes courses sont dans l'appli.
- Je n'utilise plus aucun autre outil d'organisation.
- Coût mensuel : 0 €.
