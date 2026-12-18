# Notes de Mon QG

Ce fichier dit où en est l'appli, comment la lancer et la mettre en ligne, et comment réparer les pannes courantes.

## Où on en est

| Étape | État |
| --- | --- |
| 0. Comptes gratuits | Terminée le 5 décembre 2026 (guide : [docs/etape-0-comptes.md](docs/etape-0-comptes.md)) |
| 1. Squelette PWA, champ rapide, to-do en local | En cours : en ligne depuis le 18 décembre 2026, à utiliser une journée sur l'iPhone |
| 2. Supabase : connexion Google, tables, synchro | À faire |
| 3. Bilan du soir et report automatique | À faire |
| 4. Catégories et Google Agenda | À faire |
| 5. Capture Siri et widgets | À faire |
| 6. Habitudes, sport, courses | À faire |
| 7. Démarrage rapide | À faire |
| 8. Export des données | À faire |

Prochaine action : installer l'appli sur l'iPhone et l'utiliser une journée.

### Ce que fait l'appli à l'étape 1

- Champ rapide en haut : « Réviser TOEIC vendredi 18h ». Pendant la frappe, une ligne montre ce qui est compris (« Vendredi 18:00 · Études · moyenne »). Bouton + ou Entrée pour valider.
- Comprend : aujourd'hui, ce soir, demain, après-demain, lundi… dimanche (le prochain), « le 12/12 », « 12 décembre », « 18h », « 18h30 », « à midi », « urgent » ou « ! », et `#sport` pour imposer une catégorie. Sans date : Inbox. Une heure sans date : aujourd'hui (ou demain si l'heure est passée).
- Vues : Aujourd'hui (3 priorités, le reste replié), 7 jours (le plus lointain replié dans « Plus tard »), Inbox, Fait (30 jours), Réglages (mots-clés des catégories).
- Toucher le rond coche la tâche ; toucher le titre ouvre la fenêtre de modification (date, heure, priorité, catégorie, durée, note, supprimer).
- Report automatique : une tâche non faite revient le lendemain dans Aujourd'hui, sans message (les reports sont comptés pour le futur bilan).
- Fonctionne hors connexion. Les données restent sur l'appareil jusqu'à l'étape 2.

## Maquette de l'écran d'accueil iPhone

[docs/maquette-ecran-accueil.png](docs/maquette-ecran-accueil.png) : la cible pour l'étape 5 (widgets).

- En haut : grand widget « Ma journée » (événements du jour, 3 priorités, « + N autres tâches »).
- Au milieu : « À venir · Sport » (widget Calendrier d'iOS) et « Capture » (boutons Tâche et Événement).
- En bas : Gmail, l'icône QG et l'icône Agenda. Par rapport à CLAUDE.md, cette maquette ajoute l'icône Agenda.
- Couleurs : bleu = Pro, orange = Sport.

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
- secret du client Google (le premier secret, passé par erreur dans le chat, a été supprimé le 5 décembre 2026 et remplacé) ;
- codes de secours GitHub.

## Lancer et mettre en ligne l'appli

### Tester sur le PC
Fenêtre **PowerShell**, dans le dossier `mon-qg` :

```powershell
py tools/dev-server.py
```

Puis ouvre <http://localhost:5173> dans le navigateur. `Ctrl + C` dans PowerShell pour arrêter.
Tests du champ rapide : <http://localhost:5173/tests/parser-tests.html> (tout doit être coché en vert).

### Mettre en ligne une modification
Fenêtre **PowerShell**, dans le dossier `mon-qg` :

```powershell
git add -A
git commit -m "Ce que j'ai changé"
git push
```

GitHub Pages met l'appli à jour en 1 à 2 minutes sur <https://spec82.github.io/mon-qg/>.

### Installer l'appli sur l'iPhone
Dans **Safari** : ouvre <https://spec82.github.io/mon-qg/> → bouton **Partager** → **Sur l'écran d'accueil** → **Ajouter**.
Utilise toujours l'icône QG ensuite : Safari et l'icône ont chacun leurs propres données (jusqu'à l'étape 2).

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
| `js/store.js` | Enregistre les tâches sur l'appareil, report automatique |
| `js/config.js` | Catégories par défaut, mots-clés, priorités : modifiable sans risque |
| `js/dates.js` | Calculs et affichage des dates en français |
| `js/ui.js` | Petits outils d'affichage (message en bas de l'écran…) |
| `sw.js` | Copie de l'appli sur l'appareil pour le mode hors connexion |
| `manifest.webmanifest` | Nom, icône et couleurs de l'appli installée |
| `icons/` | Icônes ; `tools/make-icons.ps1` les recrée |
| `tests/` | Tests du champ rapide |
| `tools/dev-server.py` | Serveur local pour tester sur le PC |

## Choix faits et pourquoi

- **Google Cloud en mode personnel** (et non « Test » puis « Production ») : pas d'expiration au bout de 7 jours, pas d'écran d'avertissement, pas de vérification. Seul le compte Google qui a créé le projet peut se connecter. Choix définitif pour ce projet.
- **Supabase à Paris** : serveur le plus proche.
- **Adresse e-mail noreply de GitHub dans Git** : le dépôt est public, ta Gmail n'apparaît pas dans l'historique.
- À décider à l'étape 2 : la permission Google demandée. `calendar.app.created` (accès seulement aux agendas créés par l'appli) serait plus sûr que `calendar` (tout ton agenda), s'il suffit pour nos besoins.

## Pannes courantes

### L'iPhone n'affiche pas la dernière version de l'appli
Ferme complètement l'appli (balaye-la vers le haut dans le sélecteur d'applis), attends 1 à 2 minutes après le `git push`, puis rouvre-la avec du réseau. L'appli charge toujours la version en ligne d'abord ; la copie hors connexion ne sert que sans réseau.

### L'adresse de l'appli affiche une erreur 404
GitHub Pages est désactivé. Ouvre <https://github.com/SPEC82/mon-qg/settings/pages> : sous **Branch**, choisis **main** et **/ (root)**, puis clique sur **Save**. Le site revient en 1 à 2 minutes.

### Mes tâches ont disparu sur l'iPhone
Vérifie que tu ouvres l'appli depuis l'icône QG, et pas depuis Safari : les deux ont des données séparées. Jusqu'à l'étape 2, les tâches ne sont que sur l'appareil où tu les as créées.

### Le serveur local ne démarre pas (« accès à un socket… interdit »)
Le port est déjà pris par un autre programme. Lance le serveur sur un autre port : `py tools/dev-server.py 5174`, puis ouvre <http://localhost:5174>.

### L'appli n'arrive plus à lire ou écrire les données (projet Supabase en pause)
Un projet gratuit sans activité pendant 7 jours est mis en pause. Les données sont conservées.
Réparer : <https://supabase.com/dashboard> → ouvre le projet `mon-qg` → **Restore project**. Compter quelques minutes.

### Google Agenda ne se met plus à jour (autorisation Google expirée)
En mode personnel, l'autorisation n'expire pas au bout de 7 jours. Elle peut quand même sauter si :
- tu as retiré l'accès dans <https://myaccount.google.com/permissions> ;
- l'appli n'a pas utilisé Google pendant 6 mois ;
- tu as changé le mot de passe de ton compte Google.

Réparer : déconnecte-toi de l'appli et reconnecte-toi avec Google (la marche à suivre exacte sera ajoutée à l'étape 2).

### Erreur `redirect_uri_mismatch` à la connexion Google
L'adresse de retour dans Google Cloud ne correspond pas exactement à celle de Supabase.
Réparer : Google Cloud → **Google Auth Platform** → **Clients** → ton client → **Authorized redirect URIs** doit contenir exactement `https://XXXX.supabase.co/auth/v1/callback` (https, pas de `/` final). Attendre jusqu'à quelques heures après une modification.

### Le secret du client Google est perdu
Il n'est affiché qu'une fois. Réparer : Google Cloud → **Google Auth Platform** → **Clients** → ton client → **Add secret**, coller le nouveau secret dans Supabase, puis désactiver et supprimer l'ancien.

### Le client Google a disparu
Google supprime un client OAuth inutilisé pendant 6 mois. Réparer : en recréer un (partie C du guide de l'étape 0) et mettre le nouvel ID et le nouveau secret dans Supabase.

### Jeton personnel (Siri, widget) à renouveler
À venir à l'étape 5.
