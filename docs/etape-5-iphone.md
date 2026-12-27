# Étape 5 : Siri et l'écran d'accueil de l'iPhone

À faire une seule fois, sur l'iPhone. Compte 20 à 30 minutes, en plusieurs fois si tu veux : chaque partie marche seule.
Selon ta version d'iOS, un mot peut changer un peu. Si tu ne trouves pas une action, tape une partie de son nom dans la recherche.

## Partie 1 : « Ouvre QG » (1 minute)

Ce mini-raccourci sert à ouvrir l'icône QG depuis le widget, au lieu de Safari.

1. App **Raccourcis** → **+** en haut à droite.
2. Cherche et ajoute l'action **Ouvrir l'app**.
3. Touche le mot **App** et choisis **QG** dans la liste.
4. Touche le nom en haut → **Renommer** → `Ouvre QG` → **OK**.
5. Touche le raccourci pour l'essayer : QG doit s'ouvrir.

QG n'est pas dans la liste ? Passe à la suite, et mets l'adresse de l'appli dans le script (ligne `TAP_URL`, voir la partie 4).

## Partie 2 : « Ajoute à QG » (10 minutes)

### Prendre le jeton
1. Ouvre l'appli avec l'**icône QG** → **Réglages** → **Siri et widget** → **Créer le jeton**.
2. Touche **Copier le jeton**.

### Créer le raccourci
3. App **Raccourcis** → **+**.
4. Ajoute l'action **Demander une entrée**. Comme question, écris `Quelle tâche ?`.
5. Ajoute l'action **Obtenir le contenu de l'URL**, puis touche la flèche (ou **En afficher plus**) pour voir ses options :
   - **Méthode** : `POST`
   - **Corps** (parfois « Demander le corps ») : `JSON`
   - **Ajouter un nouveau champ** → **Texte** : clé `jeton`, valeur : **colle ton jeton**
   - **Ajouter un nouveau champ** → **Texte** : clé `texte`, valeur : touche la case, puis choisis la réponse de la question dans la barre au-dessus du clavier (**Entrée fournie** ou **Demander une entrée**)
6. Retourne dans QG → **Copier l'adresse**. Reviens dans Raccourcis, touche **URL** en haut de l'action, et colle.
7. Ajoute l'action **Afficher le résultat**. Elle affiche toute seule le **Contenu de l'URL**.
8. Touche le nom en haut → **Renommer** → `Ajoute à QG` → **OK**.

### Essayer
9. Touche le raccourci, écris `Essai demain 18h`, valide. L'iPhone demande l'autorisation de se connecter : **Toujours autoriser**.
10. Tu dois lire « Ajouté : essai, demain 18 h ».
11. Dis : **« Dis Siri, ajoute à QG »**. Siri demande « Quelle tâche ? », tu réponds, et il confirme.

La phrase à dire est le **nom du raccourci**. Si Siri comprend mal « QG », renomme-le, par exemple `Nouvelle idée`.

## Partie 3 : « Événement QG » (2 minutes)

Pour un rendez-vous, qui va directement dans Google Agenda.

1. Dans Raccourcis, appuie longtemps sur **Ajoute à QG** → **Dupliquer**.
2. Renomme la copie `Événement QG`, et change la question en `Quel événement ?`.
3. Dans **Obtenir le contenu de l'URL**, ajoute un champ **Texte** : clé `type`, valeur `événement`.
4. Essaie avec `Dentiste vendredi 14h`. Il faut toujours une date.

## Partie 4 : le widget « Ma journée » (5 minutes)

1. App Store → installe **Scriptable** (gratuit ; ses achats intégrés ne servent à rien ici).
2. QG → **Réglages** → **Siri et widget** → **Préparer le script** → **Copier le script**.
3. Scriptable → **+** en haut à droite → colle.
4. Touche le bouton **▶** en bas. Scriptable demande l'accès au calendrier : accepte l'**accès complet**. Un aperçu de ta journée s'affiche.
5. Touche le nom du script en haut, et écris `Ma journée`. Puis **Done**.
6. Sur l'écran d'accueil : appui long sur un endroit vide → **Modifier** → **Ajouter un widget** → **Scriptable** → la **grande** taille → **Ajouter le widget**.
7. Appui long sur le widget → **Modifier le widget** → **Script** → `Ma journée`.

Le script contient ton jeton : ne le partage pas.
Seulement si QG n'était pas dans la liste de la partie 1 : dans le script, remplace la ligne `const TAP_URL = …` par `const TAP_URL = 'https://spec82.github.io/mon-qg/';`

## Partie 5 : ranger l'écran d'accueil

Un écran d'iPhone a 6 rangées de 4 cases, et le grand widget en prend 4. La maquette ne tient donc pas en entier sur une page. Cette version tient :

| Zone | Contenu |
| --- | --- |
| 4 rangées du haut | Grand widget **Ma journée** |
| En bas à gauche | Petit widget **Calendrier** (un ou plusieurs, voir plus bas) |
| En bas à droite | 4 icônes : **+ Tâche**, **+ Événement**, **Gmail**, **Agenda** |
| Barre du bas (Dock) | **QG** |

- **Les boutons + Tâche et + Événement** : Raccourcis → appui long sur le raccourci → **Partager** → **Sur l'écran d'accueil**. Tu peux y donner un autre nom à l'icône : `+ Tâche`, `+ Événement`. La phrase pour Siri ne change pas.
- **Un widget par catégorie** : ajoute un petit widget **Calendrier**, appui long → **Modifier le widget** → choisis seulement « QG · Sport ». Recommence pour « QG · Pro »… Pour gagner de la place, fais glisser un petit widget **sur** l'autre : ils forment une pile, et tu passes de l'un à l'autre en balayant.
- **Gmail** : l'app Gmail a aussi un widget, à mettre sur la page suivante si tu veux voir tes mails.
- **Autre choix pour les boutons** : un widget **Raccourcis** de taille moyenne montre les raccourcis d'un dossier, mais il prend 2 rangées entières.

## Vérifier que tout marche

1. Dis « Dis Siri, ajoute à QG », puis « Essai widget aujourd'hui 23 heures ».
2. Regarde le widget : iOS le met à jour quand il veut, en général dans le quart d'heure. Pour voir tout de suite : Scriptable → touche `Ma journée`.
3. Ouvre QG : la tâche y est. Supprime-la.

## Ce que chaque jeton peut faire

| Jeton | Peut | Ne peut pas |
| --- | --- | --- |
| Siri et boutons | ajouter une tâche ou un événement | lire, modifier ou supprimer |
| Widget | lire la journée | ajouter, modifier ou supprimer |

iPhone perdu, ou jeton partagé par erreur : QG sur le PC → **Réglages** → **Siri et widget** → **Désactiver**.
