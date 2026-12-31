# Notes de Mon QG

Ce fichier dit où en est l'appli, comment la lancer et la mettre en ligne, et comment réparer les pannes courantes.

## Où on en est

| Étape | État |
| --- | --- |
| 0. Comptes gratuits | Terminée le 5 décembre 2026 (guide : [docs/etape-0-comptes.md](docs/etape-0-comptes.md)) |
| 1. Squelette PWA, champ rapide, to-do en local | Terminée le 21 décembre 2026 (essayée sur l'iPhone) |
| 2. Supabase : connexion Google, tables, synchro | Terminée le 26 décembre 2026 : une tâche ajoutée sur le PC apparaît sur l'iPhone |
| 3. Bilan du soir et report automatique | En cours : en ligne depuis le 26 décembre 2026, 3 bilans de suite à faire en moins de 10 minutes |
| 4. Catégories et Google Agenda | Terminée le 26 décembre 2026 : rappel d'une tâche reçu sur l'iPhone |
| 5. Capture Siri et widgets | En cours : en ligne depuis le 27 décembre 2026, raccourcis « Ajoute à QG », « Ouvre QG » et widget « Ma journée » installés sur l'iPhone le 31 décembre ; reste à confirmer l'ajout à la voix (guide : [docs/etape-5-iphone.md](docs/etape-5-iphone.md)) |
| 6. Suivi sportif, liste de courses, habitudes | À faire, quand la partie calendrier sera au point (voir « Mes objectifs pour la suite ») |
| 7. Démarrage rapide | À faire |
| 8. Export des données | À faire |

Prochaines actions : confirmer l'ajout à la voix (étape 5), ranger l'écran d'accueil (parties 3 et 5 du guide), et faire encore 2 bilans de suite (étape 3 ; le message de fin donne la durée).

- Bilan 1 : fait le 26 décembre 2026 (durée à noter)
- Bilan 2 :
- Bilan 3 :

### Ce que fait l'appli à l'étape 1

- Champ rapide en haut : « Réviser TOEIC vendredi 18h ». Pendant la frappe, une ligne montre ce qui est compris (« Vendredi 18:00 · Études · moyenne »). Bouton + ou Entrée pour valider.
- Comprend : aujourd'hui, ce soir, demain, après-demain, lundi… dimanche (le prochain), « le 12/12 », « 12 décembre », « 18h », « 18h30 », « à midi », « urgent » ou « ! », et `#sport` pour imposer une catégorie. Sans date : Inbox. Une heure sans date : aujourd'hui (ou demain si l'heure est passée).
- Vues : Aujourd'hui (3 priorités, le reste replié), 7 jours (le plus lointain replié dans « Plus tard »), Inbox, Fait (30 jours), Réglages (mots-clés des catégories).
- Toucher le rond coche la tâche ; toucher le titre ouvre la fenêtre de modification (date, heure, priorité, catégorie, durée, note, supprimer).
- Report automatique : une tâche non faite revient le lendemain dans Aujourd'hui, sans message (les reports sont comptés pour le futur bilan).
- Fonctionne hors connexion.

### Ce que fait l'appli à l'étape 2

- Réglages → **Se connecter avec Google** : les mêmes tâches sur l'iPhone et le PC. L'appli ne demande que le nom et l'e-mail, pas encore l'agenda.
- Tout est d'abord enregistré sur l'appareil, puis envoyé. Sans réseau, les modifications attendent et partent toutes seules au retour de la connexion.
- Échange à l'ouverture de l'appli, après chaque modification, et toutes les 30 secondes quand elle est affichée.
- La même tâche modifiée sur deux appareils : la modification la plus récente gagne.
- Le report automatique est calculé par chaque appareil et n'est pas envoyé : un appareil resté fermé ne peut donc pas décocher ce qui a été fait ailleurs. Conséquence pour l'étape 5 : le widget devra faire le même calcul.

### Ce que fait l'appli à l'étape 3

- **Bilan du soir** : proposé en haut d'Aujourd'hui à partir de l'heure réglée (20 h par défaut). L'après-midi, un lien discret permet de le faire en avance. Lien direct : <https://spec82.github.io/mon-qg/#bilan>.
  1. Ce que j'ai fait, et ce que je peux encore cocher.
  2. Ce qui reste : tout passe à demain ; un tap envoie une tâche dans l'Inbox. Après 3 reports : garder, planifier ou abandonner. Sans réponse, elle passe à demain comme les autres.
  3. Les 3 priorités de demain, déjà choisies ; un tap sur l'étoile pour changer. On peut aussi en prendre une dans l'Inbox.
- Un écran vide est sauté. Rien n'est modifié avant **Terminer**, sauf les tâches cochées.
- Bilan pas fait : aucun message, les tâches passent au lendemain toutes seules.
- **Mode léger** (Réglages) : un seul écran, le reste est automatique.
- La journée finit à **4 h du matin** : un bilan fait à 0 h 30 compte pour la veille. Le report automatique attend donc 4 h, ce qui ne se voit pas dans les listes. Le widget (étape 5) devra suivre la même règle.
- La notification du bilan vient de Google Agenda (étape 4).

### Ce que fait l'appli à l'étape 4

- Réglages → **Relier Google Agenda** : à faire une seule fois, sur un seul appareil. Les autres suivent.
- L'appli crée 5 agendas dans Google : « QG · Pro », « QG · Études », « QG · Sport », « QG · Perso » et « QG · Bilan ».
- Une tâche avec une date devient un événement dans l'agenda de sa catégorie. Avec une heure : rappel 15 minutes avant (réglable). Sans heure : événement sur la journée, rappel la veille à 20 h. Sans date : rien dans l'agenda.
- Tâche modifiée : l'événement suit en quelques secondes. Tâche faite ou supprimée : l'événement disparaît.
- **Sens unique** : une tâche se modifie dans l'appli, pas dans Google Agenda. Un changement fait dans Google n'est pas vu par l'appli, et sera écrasé si la tâche change.
- Bouton **Événement** (sous le champ rapide) : il devient noir, puis **+** valide. Crée un rendez-vous directement dans Google Agenda (1 heure, rappel comme les tâches). Il n'est pas gardé dans l'appli : pour le modifier ou le supprimer, passe par Google Agenda.
- « déjà pris : … » dans la ligne d'aperçu quand le créneau est occupé. Simple information, jamais un blocage.
- Le bilan du soir est un événement quotidien dans « QG · Bilan », à l'heure réglée.
- **Chaque nuit vers 4 h 15** (5 h 15 en été), les tâches non faites passent au nouveau jour dans Google Agenda, même si l'appli n'a pas été ouverte.
- Nom et couleur des catégories modifiables dans Réglages. Le nom de l'agenda suit ; sa couleur se règle dans Google Agenda.
- Pas encore possible : ajouter ou supprimer une catégorie.

### Ce que fait l'appli à l'étape 5

- **« Dis Siri, ajoute à QG »** : Siri demande la tâche, l'envoie, et répond « Ajouté : réviser TOEIC, vendredi 18 h ». L'appli reste fermée. Sans date : Inbox.
- Même analyse que le champ rapide. Elle comprend aussi les tournures dictées : « 18 heures 30 », « 8 heures et demie », « demain matin », « vendredi soir ». « Pendant 2 heures » n'est pas pris pour une heure.
- Raccourci **« Événement QG »** : un rendez-vous, directement dans Google Agenda. Il faut une date.
- L'événement d'une tâche datée arrive dans Google Agenda quelques secondes après, avec son rappel.
- **Widget « Ma journée »** : les événements du jour encore à venir, puis les 3 mêmes priorités que la vue Aujourd'hui, et « + N autres tâches ». Un tap ouvre QG. Sans réseau, il garde la dernière liste connue.
- Réglages → **Siri et widget** : créer, renouveler ou désactiver les jetons.

## Mes objectifs pour la suite (18 décembre 2026)

Le but : un traqueur simple pour mieux m'organiser, sans que ce soit complexe. À construire aux étapes prévues, pas avant.

- **Programme de sport** (étape 6) : je donne mon programme une fois, et les séances se placent toutes seules dans chaque semaine. Je n'ai qu'à les cocher.
  - Jours fixes, mais qui bougent selon le travail. Donc une **semaine type**, et chaque séance peut être décalée pour cette semaine seulement, sans changer le programme.
  - Ce qui compte est le nombre de séances dans la semaine (« 2 sur 3 »), pas le jour. Une séance décalée ou sautée n'affiche aucun reproche.
  - Précision du 27 décembre 2026 : le **programme complet** dans l'appli (les exercices de chaque séance) et son **suivi complet** (ce que j'ai fait, séance après séance).
    - Le programme est préparé dans une autre conversation Claude, puis rapporté ici une fois fini. Le code de l'appli, lui, reste dans ce projet.
    - Pour rester sous 10 minutes par jour : cocher la séance en un tap suffit ; noter les charges ou les répétitions reste facultatif.
  - À voir à l'étape 6 : une deuxième semaine type (semaine chantier, semaine école) si une seule ne suffit pas.
- **Suivi nutritif** (étape 6, à côté du sport), au plus simple : au début, seulement ma **liste de courses**, remplie au fur et à mesure. Pas de calories à compter.
- **Rappels importants** et **événements importants à venir** : deux choses séparées, pour ne pas tout mélanger.
  - Rappel = une tâche. Elle se coche, et elle est reportée si elle n'est pas faite.
  - Événement = un rendez-vous fixe (étape 4). Il ne se coche pas et ne se reporte jamais.
- **Un seul calendrier, sans superpositions** (étape 4) : tout est visible ensemble dans Google Agenda, avec une couleur par catégorie. Les agendas « QG · … » restent séparés pour les widgets. Idée à valider : avant d'ajouter, l'appli regarde si le créneau est pris et l'écrit dans la ligne d'aperçu (« Déjà pris : Dentiste 18:00 »), sans bloquer ni poser de question.

## Maquette de l'écran d'accueil iPhone

[docs/maquette-ecran-accueil.png](docs/maquette-ecran-accueil.png) : la cible pour l'étape 5 (widgets).

- En haut : grand widget « Ma journée » (événements du jour, 3 priorités, « + N autres tâches »).
- Au milieu : « À venir · Sport » (widget Calendrier d'iOS) et « Capture » (boutons Tâche et Événement).
- En bas : Gmail, l'icône QG et l'icône Agenda. Par rapport à CLAUDE.md, cette maquette ajoute l'icône Agenda.
- Couleurs : bleu = Pro, orange = Sport.
- Demande du 18 décembre 2026 : **un widget par catégorie** (un pour le sport, un pour le boulot…), mis à jour tout seul.
  - **Solution retenue : le widget Calendrier d'Apple, posé une fois par catégorie.** Testé sur l'iPhone le 18 décembre 2026 : chaque widget garde ses propres calendriers (appui long sur le widget, puis « Modifier le widget »). Il suffira de choisir « QG · Sport », « QG · Pro »… une fois ces agendas créés à l'étape 4.
  - Limite : ce widget ne montre que ce qui a une date. Les tâches sans date (Inbox) et les 3 priorités passeront par le widget Scriptable « Ma journée » (étape 5). Le même script pourra aussi filtrer par catégorie si besoin (`args.widgetParameter`).
  - Compte Google ajouté sur l'iPhone le 18 décembre 2026 (Réglages > Apps > Calendrier > Comptes de calendrier) : c'est nécessaire pour que les widgets voient les agendas Google. L'agenda Gmail est visible et coché dans l'app Calendrier.
  - Attention : décocher un calendrier dans l'app Calendrier le masque dans toute l'app. Ce n'est pas un réglage par widget.
  - À vérifier à l'étape 4 : le délai d'arrivée des événements Google dans le widget, et l'absence de double notification (app Calendrier et app Google Agenda).

## Infos du projet (publiques, rien de secret ici)

- Git : version 2.56 installée sur le PC. Nom : `S PEC`. E-mail : `365267603+SPEC82@users.noreply.github.com` (adresse noreply de GitHub). Branche par défaut : `main`.
- Pseudo GitHub : `SPEC82`
- Dépôt GitHub (public) : <https://github.com/SPEC82/mon-qg>. GitHub Pages publie la branche `main`, dossier `/ (root)`.
- Adresse de l'appli : `https://spec82.github.io/mon-qg/` (GitHub Pages écrit toujours le pseudo en minuscules)
- Supabase, Project URL : `https://htxcxvpjdemrfqldcray.supabase.co`
- Supabase, clé publishable (publique, faite pour le navigateur) : `sb_publishable_JIbrc1ngNfVdau6iMngNUw_gMC676h7`
- Supabase, région : West EU (Paris)
- Adresse de retour Google (à mettre dans Google Cloud) : `https://htxcxvpjdemrfqldcray.supabase.co/auth/v1/callback`
- Google Cloud : projet `personal-mode-app` en **mode personnel** (seule ta Gmail peut se connecter). API Google Calendar activée.
- Google Cloud, client OAuth `mon-qg` (Application Web). ID client (public) : `387279433084-hql1amn38mqn4aptliqub6ep2h4of55r.apps.googleusercontent.com`
  - Origine JavaScript autorisée : `https://spec82.github.io`
  - URI de redirection autorisé : `https://htxcxvpjdemrfqldcray.supabase.co/auth/v1/callback`

## Où sont les secrets

Aucun secret dans ce dossier ni sur GitHub. Ils sont dans ton gestionnaire de mots de passe (ou un dossier hors de `mon-qg`) :

- mot de passe de la base Supabase ;
- secret du client Google, aussi enregistré dans Supabase → Edge Functions → Secrets, sous le nom `GOOGLE_CLIENT_SECRET` (le premier secret, passé par erreur dans le chat, a été supprimé le 5 décembre 2026 et remplacé) ;
- codes de secours GitHub.

## Lancer et mettre en ligne l'appli

### Tester sur le PC
Fenêtre **PowerShell**, dans le dossier `mon-qg` :

```powershell
py tools/dev-server.py
```

Puis ouvre <http://localhost:5173> dans le navigateur. `Ctrl + C` dans PowerShell pour arrêter.
Tests : <http://localhost:5173/tests/parser-tests.html> (champ rapide), <http://localhost:5173/tests/sync-tests.html> (synchronisation), <http://localhost:5173/tests/review-tests.html> (bilan), <http://localhost:5173/tests/agenda-tests.html> (Google Agenda) et <http://localhost:5173/tests/widget-tests.html> (Siri et widget). Tout doit être coché en vert.
Aperçu du widget sur le PC, avec de fausses données : <http://localhost:5173/tests/widget-preview.html>.
Attention : une fois connecté sur `localhost`, tu modifies tes vraies tâches. Pour essayer avec de fausses tâches, ouvre plutôt <http://127.0.0.1:5173> sans te connecter.

### Mettre en ligne une modification
Fenêtre **PowerShell**, dans le dossier `mon-qg` :

```powershell
git add -A
git commit -m "Ce que j'ai changé"
git push
```

GitHub Pages met l'appli à jour en 1 à 2 minutes sur <https://spec82.github.io/mon-qg/>.

### Modifier une fonction (chez Supabase)
`git push` ne met pas à jour cette partie : les 3 fonctions vivent chez Supabase.
1. Modifie le fichier dans `supabase/functions/` sur le PC, et vérifie les tests.
2. Ouvre <https://supabase.com/dashboard/project/htxcxvpjdemrfqldcray/functions>, choisis la fonction (`agenda`, `capture` ou `widget`), puis **Code**. Remplace tout le contenu du fichier par le tien.
3. **Deploy updates**, puis confirme.
Si ça ne marche plus : onglet **Logs** de la même page, la ligne rouge donne la raison.

**Tu as modifié `js/parser.js`, `js/day.js`, `js/dates.js`, `js/review.js` ou `js/config.js` ?** `capture` et `widget` s'en servent : elles les lisent sur GitHub au moment du **Deploy updates**. Après le `git push`, attends 5 minutes, puis redéploie ces deux fonctions sans rien changer à leur code (ajoute un espace si le bouton est gris). Sinon, l'appli et Siri ne comprendraient plus les phrases de la même façon.

### Installer l'appli sur l'iPhone
Dans **Safari** : ouvre <https://spec82.github.io/mon-qg/> → bouton **Partager** → **Sur l'écran d'accueil** → **Ajouter**.
Utilise toujours l'icône QG ensuite : Safari et l'icône ont chacun leur propre connexion.

## Comment l'appli est rangée

| Fichier | Rôle |
| --- | --- |
| `index.html` | La page : champ rapide, zone des vues, onglets du bas, fenêtre de modification |
| `css/style.css` | L'apparence. Toutes les couleurs sont en haut du fichier |
| `js/app.js` | Le chef d'orchestre : démarrage, onglets, champ rapide, changement de jour |
| `js/parser.js` | Comprend les phrases en français (dates, heures, urgence, catégorie) |
| `js/views.js` | Dessine les listes : Aujourd'hui, 7 jours, Inbox, Fait |
| `js/editor.js` | La fenêtre « Modifier la tâche » |
| `js/settings.js` | L'écran Réglages |
| `js/account.js` | La partie « Synchronisation » des réglages : connexion, état, déconnexion |
| `js/review.js` | Les règles du bilan : quand le proposer, ce que devient chaque tâche, les priorités de demain |
| `js/review-view.js` | Les 3 écrans du bilan |
| `js/day.js` | Les tâches du jour et leur ordre : sert à la vue Aujourd'hui et au widget |
| `js/tokens.js` | Fabrique les jetons personnels et leur empreinte |
| `js/phone-view.js` | La partie « Siri et widget » des réglages |
| `js/agenda.js` | Google Agenda côté appli : quand l'appeler, rendez-vous en attente, créneaux déjà pris |
| `js/agenda-view.js` | La partie « Google Agenda » des réglages : relier, état, choix du rappel |
| `js/store.js` | Enregistre les tâches sur l'appareil, report automatique, liste de ce qui reste à envoyer |
| `js/sync.js` | Décide quand échanger avec Supabase et dans quel ordre |
| `js/supabase.js` | Parle à Supabase : connexion Google, lecture et envoi |
| `supabase/etape-2-tables.sql` | Les tables et leur protection (déjà exécuté le 21 décembre 2026) |
| `supabase/etape-3-reglages.sql` | La table des réglages (déjà exécuté le 26 décembre 2026) |
| `supabase/etape-4-agenda.sql` | Les tables de Google Agenda, illisibles depuis un navigateur (déjà exécuté le 26 décembre 2026) |
| `supabase/etape-4-nuit.sql` | Mise à jour automatique chaque nuit (déjà exécuté le 27 décembre 2026) |
| `supabase/functions/agenda/index.ts` | La fonction qui parle à Google Agenda. Elle tourne chez Supabase |
| `supabase/functions/agenda/plan.js` | Les calculs de cette fonction : quel événement, quel agenda, quel rappel |
| `supabase/etape-5-jetons.sql` | La table des jetons personnels (déjà exécuté le 27 décembre 2026) |
| `supabase/functions/capture/index.ts` | La fonction que Siri appelle : comprend la phrase, ajoute, répond |
| `supabase/functions/widget/index.ts` | La fonction que le widget appelle : donne les priorités du jour |
| `scriptable/ma-journee.js` | Le widget « Ma journée », à copier depuis les réglages de QG |
| `docs/etape-5-iphone.md` | Le guide d'installation sur l'iPhone |
| `js/config.js` | Catégories par défaut, mots-clés, priorités, adresse publique de Supabase |
| `js/dates.js` | Calculs et affichage des dates en français |
| `js/ui.js` | Petits outils d'affichage (message en bas de l'écran…) |
| `sw.js` | Copie de l'appli sur l'appareil pour le mode hors connexion |
| `manifest.webmanifest` | Nom, icône et couleurs de l'appli installée |
| `icons/` | Icônes ; `tools/make-icons.ps1` les recrée |
| `tests/` | Tests du champ rapide, de la synchronisation, du bilan, de Google Agenda, de Siri et du widget ; `widget-preview.html` montre le widget sur le PC |
| `tools/dev-server.py` | Serveur local pour tester sur le PC |

## Choix faits et pourquoi

- **Google Cloud en mode personnel** (et non « Test » puis « Production ») : pas d'expiration au bout de 7 jours, pas d'écran d'avertissement, pas de vérification. Seul le compte Google qui a créé le projet peut se connecter. Choix définitif pour ce projet.
- **Supabase à Paris** : serveur le plus proche.
- **Adresse e-mail noreply de GitHub dans Git** : le dépôt est public, ta Gmail n'apparaît pas dans l'historique.
- **Bibliothèque `supabase-js` 2.121.0** (gratuite), chargée depuis jsDelivr en version figée, avec une empreinte qui bloque un fichier modifié. Pour changer de version : `js/config.js` (adresse et empreinte) et `sw.js` (adresse).
- **Connexion par e-mail désactivée dans Supabase** : seul Google reste, et le mode personnel n'accepte que ton compte.
- **Adresses de retour autorisées dans Supabase** (Authentication → URL Configuration) : `https://spec82.github.io/mon-qg/` et `http://localhost:5173/`.
- **Permissions Google Agenda les plus limitées** : `calendar.app.created` (seulement les agendas créés par l'appli) et `calendar.freebusy` (heures occupées de l'agenda principal, jamais le contenu). Conséquence constatée le 26 décembre 2026 : Google refuse de changer la couleur d'un agenda (erreur 401), alors que sa documentation dit le contraire. Les couleurs se règlent donc une fois à la main (fait le 26 décembre 2026 : Pro bleu, Études violet, Sport orange, Perso turquoise, Bilan gris). Pour changer : Google Agenda sur le PC, survole l'agenda dans la liste de gauche, puis **⋮**.
- **Tables à part pour Google** (`google_tokens`, `google_calendars`, `google_events`) au lieu des colonnes `gcal_event_id`, `sync_state`, `gcal_calendar_id` et `review_gcal_event_id` prévues dans CLAUDE.md : aucun navigateur ne peut les lire, et l'appli n'a pas à s'en occuper. Les colonnes existent encore mais ne servent pas.
- **Agenda « QG · Bilan » séparé** : le rappel quotidien n'encombre pas les widgets des catégories.
- **L'autorisation Google ne reste pas sur l'appareil** : l'appli l'envoie à Supabase juste après la connexion, puis l'efface.
- **Deux jetons personnels au lieu d'un** : celui de Siri peut seulement ajouter, celui du widget peut seulement lire. L'un peut être changé sans casser l'autre. Un jeton est montré une seule fois et n'est enregistré nulle part ; la base ne garde que son empreinte.
- **« Verify JWT » désactivé pour `capture` et `widget`** (décidé le 27 décembre 2026) : ces fonctions vérifient elles-mêmes le jeton, et refusent tout sans lui. Cela évite de coller une clé de plus dans chaque raccourci. Ce réglage reste activé pour `agenda`.
- **Le jeton est dans le contenu de l'envoi, pas dans l'adresse** : une adresse peut rester dans des journaux.
- **`webapp://` pour ouvrir QG depuis le widget** : cette adresse ouvre l'icône QG et non Safari. Elle marche sur mon iPhone (31 décembre 2026), mais Apple ne la documente pas : elle peut cesser de marcher après une mise à jour d'iOS.
- **Une seule analyse des phrases** : `capture` et `widget` lisent `js/parser.js` et `js/day.js` sur GitHub au lieu d'en avoir une copie. Supabase refuse de les lire sur `github.io`, mais accepte `raw.githubusercontent.com`.

## Pannes courantes

### L'iPhone n'affiche pas la dernière version de l'appli
Ferme complètement l'appli (balaye-la vers le haut dans le sélecteur d'applis), attends 1 à 2 minutes après le `git push`, puis rouvre-la avec du réseau. L'appli charge toujours la version en ligne d'abord ; la copie hors connexion ne sert que sans réseau.

### L'adresse de l'appli affiche une erreur 404
GitHub Pages est désactivé. Ouvre <https://github.com/SPEC82/mon-qg/settings/pages> : sous **Branch**, choisis **main** et **/ (root)**, puis clique sur **Save**. Le site revient en 1 à 2 minutes.

### Mes tâches ont disparu sur l'iPhone
Vérifie que tu ouvres l'appli depuis l'icône QG, et pas depuis Safari. Puis regarde **Réglages → Synchronisation** : si « Se connecter avec Google » s'affiche, reconnecte-toi, les tâches reviennent.

### Une tâche n'apparaît pas sur l'autre appareil
Regarde **Réglages → Synchronisation** sur les deux appareils : même compte, et « À jour ». Touche **Synchroniser**. Si « Hors connexion » s'affiche alors qu'il y a du réseau, le projet Supabase est peut-être en pause (voir plus bas).

### Le serveur local ne démarre pas (« accès à un socket… interdit »)
Le port est déjà pris par un autre programme. Lance le serveur sur un autre port : `py tools/dev-server.py 5174`, puis ouvre <http://localhost:5174>.

### L'appli n'arrive plus à lire ou écrire les données (projet Supabase en pause)
Un projet gratuit sans activité pendant 7 jours est mis en pause. Les données sont conservées.
Réparer : <https://supabase.com/dashboard> → ouvre le projet `mon-qg` → **Resume project**. Compter quelques minutes. Déjà arrivé le 21 décembre 2026. En attendant, l'appli continue de marcher : les modifications restent sur l'appareil et partiront ensuite.

### Google Agenda ne se met plus à jour (autorisation Google expirée)
En mode personnel, l'autorisation n'expire pas au bout de 7 jours. Elle peut quand même sauter si :
- tu as retiré l'accès dans <https://myaccount.google.com/permissions> ;
- l'appli n'a pas utilisé Google pendant 6 mois ;
- tu as changé le mot de passe de ton compte Google.

Réparer : dans l'appli, **Réglages → Google Agenda → Relier à nouveau**, coche toutes les cases sur la page de Google. Tes tâches ne sont pas perdues.

### « Google ne répond pas pour le moment » reste affiché
Touche **Synchroniser** et attends une minute. Si ça continue, regarde les journaux : <https://supabase.com/dashboard/project/htxcxvpjdemrfqldcray/functions/agenda/logs>, puis la ligne rouge la plus récente. `invalid_client` : le secret `GOOGLE_CLIENT_SECRET` est absent ou faux dans Supabase → Edge Functions → Secrets.

### Un agenda « QG · … » n'apparaît pas dans le Calendrier de l'iPhone, ou un widget reste vide
1. Google n'envoie pas les nouveaux agendas à l'iPhone tout seul. Ouvre <https://calendar.google.com/calendar/syncselect>, coche les agendas « QG », puis **Enregistrer** (fait pour les 5 agendas le 26 décembre 2026).
2. Sur l'iPhone, app **Calendrier** → **Calendriers** : tire la liste vers le bas pour actualiser, et vérifie que l'agenda est coché.
3. Un widget est aussi vide quand rien n'est prévu dans cette catégorie.

### Les tâches non faites restent à la veille dans Google Agenda
Ouvre l'appli : elle les remet à jour tout de suite. Si ça revient chaque matin, la mise à jour de nuit ne marche plus. Dans Supabase → **SQL Editor** :
- voir les derniers passages : `select status, return_message, start_time from cron.job_run_details order by start_time desc limit 5;`
- la lancer à la main : `select public.start_nightly_sync();`
- l'arrêter : `select cron.unschedule('qg-nuit');`

### Je n'ai pas reçu un rappel sur l'iPhone
1. La tâche a-t-elle été cochée, supprimée ou reportée au bilan avant l'heure du rappel ? Dans ce cas, c'est normal : l'événement disparaît de Google Agenda, et son rappel avec lui.
2. La tâche a-t-elle été créée moins de 20 minutes avant son heure ? Le rappel part 15 minutes avant : l'iPhone n'a pas le temps de le recevoir.
3. L'événement est-il visible dans l'app Google Agenda de l'iPhone ? Sinon, ouvre le menu de l'app et vérifie que les agendas « QG » sont cochés, avec le bon compte.
4. L'événement est visible mais rien ne sonne : **Réglages → Notifications → Google Agenda** (autoriser), et vérifie qu'aucun mode Concentration (Sommeil, Ne pas déranger) n'est actif.

### Je reçois chaque rappel en double sur l'iPhone
Les apps Calendrier et Google Agenda préviennent toutes les deux. Garde Google Agenda, et coupe l'autre : **Réglages → Notifications → Calendrier**.

### J'ai supprimé un agenda « QG · … » dans Google
Il est recréé tout seul au prochain changement d'une tâche de cette catégorie. Il faudra lui redonner sa couleur, le cocher pour l'iPhone (voir plus haut) et le choisir à nouveau dans le widget.

### Erreur `redirect_uri_mismatch` à la connexion Google
L'adresse de retour dans Google Cloud ne correspond pas exactement à celle de Supabase.
Réparer : Google Cloud → **Google Auth Platform** → **Clients** → ton client → **Authorized redirect URIs** doit contenir exactement `https://XXXX.supabase.co/auth/v1/callback` (https, pas de `/` final). Attendre jusqu'à quelques heures après une modification.

### Le secret du client Google est perdu
Il n'est affiché qu'une fois. Réparer : Google Cloud → **Google Auth Platform** → **Clients** → ton client → **Add secret**, coller le nouveau secret dans Supabase, puis désactiver et supprimer l'ancien.

### Le client Google a disparu
Google supprime un client OAuth inutilisé pendant 6 mois. Réparer : en recréer un (partie C du guide de l'étape 0) et mettre le nouvel ID et le nouveau secret dans Supabase.

### Jeton personnel (Siri, widget) à renouveler
Signe : Siri répond « Ce jeton ne marche pas », ou le widget affiche « Jeton à renouveler ».
- **Siri** : QG → **Réglages → Siri et widget → Nouveau jeton → Copier le jeton**. Colle-le dans le champ `jeton` des deux raccourcis (« Ajoute à QG » et « Événement QG »).
- **Widget** : **Nouveau script → Copier le script**. Dans Scriptable, remplace tout le contenu du script.

### Siri ne lance pas le raccourci
Dis exactement son nom : « Dis Siri, ajoute à QG ». Si Siri comprend autre chose, renomme le raccourci avec des mots courants, par exemple « Nouvelle idée ». S'il demande de déverrouiller l'iPhone : Réglages → Siri → autoriser Siri quand l'iPhone est verrouillé.

### Siri répond « Ça n'a pas marché »
Réessaie une minute plus tard. Si ça continue, le projet Supabase est peut-être en pause (voir plus haut), ou regarde les journaux : <https://supabase.com/dashboard/project/htxcxvpjdemrfqldcray/functions/capture/logs>.

### Un tap sur le widget n'ouvre plus QG
Le widget lance le raccourci « Ouvre QG » : vérifie qu'il existe toujours, avec ce nom exact. S'il affiche une erreur, remplace son adresse `webapp://spec82.github.io/mon-qg/` par `https://spec82.github.io/mon-qg/` : QG s'ouvrira dans Safari (connexion à faire une fois).

### Le widget « Ma journée » n'est pas à jour
iOS décide du moment, en général toutes les 15 à 30 minutes, et moins souvent si la batterie est faible. Pour voir tout de suite : Scriptable → touche `Ma journée`. S'il affiche « Hors connexion », il montre la dernière liste reçue. S'il affiche « Autorise Scriptable à lire le calendrier » : Réglages → Apps → Scriptable → Calendriers → accès complet.
