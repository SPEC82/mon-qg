# Étape 0 — Créer les comptes gratuits

Durée : environ 45 minutes en tout, sur le PC, dans ton navigateur habituel.
Fais les parties **dans l'ordre** : chaque partie donne une info dont la suivante a besoin.

Deux repères dans ce guide :

- 🔒 **Secret** : à ranger dans un gestionnaire de mots de passe ou dans un fichier **en dehors** du dossier `mon-qg`. Ne le colle jamais dans le chat ni dans le projet.
- 📋 **À me donner** : info publique, tu peux la coller dans le chat.

Les consoles changent souvent d'aspect. Si un bouton n'a pas le même nom ou n'est pas au même endroit, fais une capture d'écran (touches `Win + Maj + S`), colle-la dans le chat (`Ctrl + V`) et je t'indique où cliquer. Cache tout secret visible sur la capture avant de l'envoyer.

---

## Ce qui est gratuit (vérifié le 4 décembre 2026)

| Service | Offre gratuite | Ce que QG utilisera |
| --- | --- | --- |
| GitHub | Dépôt public et GitHub Pages gratuits | 1 dépôt, 1 site |
| Supabase (offre Free) | 2 projets, base de 500 Mo, **Edge Functions incluses : 500 000 appels par mois** | 1 projet, quelques milliers d'appels par mois (widget + Siri) |
| Google Cloud | API Google Calendar gratuite | Quelques centaines d'appels par jour au maximum |

⚠️ Sur Google Cloud, **n'active jamais l'essai gratuit (« Free trial ») et n'ajoute pas de carte bancaire**. On n'en a pas besoin.

---

## Partie A — GitHub (10 min)

1. Va sur <https://github.com/signup>.
2. Entre ton e-mail (ta Gmail convient), un mot de passe 🔒, puis un **nom d'utilisateur** (pseudo).
   Choisis-le bien : il fera partie de l'adresse de l'appli, `https://pseudo.github.io/mon-qg/`. Court, en minuscules.
3. Fais la vérification demandée, puis entre le code reçu par e-mail.
4. Si GitHub propose un abonnement payant : choisis **Free** ou passe l'étape.
5. **Cache ton e-mail** (le dépôt sera public, sinon ta Gmail serait visible dans l'historique du code) :
   - en haut à droite, clic sur ta photo → **Settings** ;
   - menu de gauche → **Emails** ;
   - coche **Keep my email addresses private** ;
   - juste en dessous, GitHub affiche une adresse du type `12345678+pseudo@users.noreply.github.com`. C'est celle-là qu'on mettra dans Git.
6. Recommandé : active la double authentification, que GitHub demande de toute façon à ceux qui publient du code :
   Settings → **Password and authentication** → **Enable two-factor authentication**, avec une appli comme Google Authenticator sur l'iPhone.
   Garde les codes de secours 🔒.

📋 **À me donner** : ton pseudo GitHub, l'adresse `…@users.noreply.github.com`, et le nom à afficher dans Git (par exemple « Sacha »).

---

## Partie B — Supabase (10 min)

1. Va sur <https://supabase.com> → **Start your project** → **Continue with GitHub** → **Authorize supabase**.
   (Tu te connectes avec GitHub : pas de mot de passe en plus.)
2. Crée une organisation : un nom au choix (« perso »), type **Personal**, plan **Free – $0/month** → **Create organization**.
3. Crée le projet :
   - **Project name** : `mon-qg`
   - **Database password** : clique sur **Generate a password**, puis copie-le 🔒. On s'en servira rarement, mais garde-le.
   - **Region** : **West EU (Paris)**, la plus proche, donc la plus rapide.
   - Laisse les autres options telles quelles → **Create new project**. Attends 1 à 2 minutes.
4. Récupère deux infos. Elles sont publiques : elles sont faites pour être dans le navigateur.
   - **Project URL**, de la forme `https://abcdefgh.supabase.co`. Elle s'affiche sur la page d'accueil du projet, dans le bouton **Connect** en haut, ou dans **Project Settings** → **Data API**.
   - **La clé publique** : **Project Settings** → **API Keys** → la clé **publishable** (elle commence par `sb_publishable_`). Si tu ne vois que l'ancien système, prends la clé **anon public**.

⚠️ Ne copie jamais la clé **secret** (`sb_secret_…`) ni la clé **service_role** : elles donnent tous les droits sur ta base.

📋 **À me donner** : la Project URL et la clé publishable.

---

## Partie C — Google Cloud (15 min)

Connecte-toi avec **le compte Google de ton Google Agenda** (ta Gmail). C'est important : on utilise le **mode personnel** de Google, où **seul le compte qui a créé l'appli** peut s'y connecter.

> **Pourquoi le mode personnel ?** CLAUDE.md prévoyait le mode « Test » puis le passage en « Production ». Google propose maintenant un mode « Personal » prévu pour une appli que tu es seul à utiliser : pas d'écran d'avertissement, pas d'autorisation qui expire au bout de 7 jours, pas de vérification par Google. En plus, plusieurs développeurs signalent ces dernières semaines que le bouton « Publish app » (passage en Production) reste grisé.
> Ce choix est **définitif pour ce projet Google Cloud**. Si un jour tu veux partager l'appli avec d'autres personnes, il faudra créer un autre projet Google Cloud.

1. Va sur <https://console.cloud.google.com>.
   Si c'est ta première visite : pays **France**, accepte les conditions d'utilisation.
   Si Google propose « Free trial » ou demande une carte : **ferme ou refuse**.
2. Ouvre <https://console.cloud.google.com/auth/overview/personal>.
   - Crée un projet nommé `mon-qg`. Si Google propose le nom « personal-mode-app », remplace-le par `mon-qg` si c'est possible, sinon garde-le.
   - **Application type** : **Web application**.
   - Ne coche **pas** « Use this client for an AI-powered agent ».
   - Coche les conditions d'utilisation → **Continue**.
   - Une fenêtre « OAuth client created » affiche l'**ID client** et le **code secret du client**. Clique sur **Download JSON** 🔒.
     **Le secret n'est affiché qu'une seule fois.** Range ce fichier JSON **en dehors** du dossier `mon-qg` (gestionnaire de mots de passe, ou par exemple `Documents\secrets\`).
   - Si tu ne vois pas d'option « Personal » : arrête-toi et envoie-moi une capture d'écran.
3. Active l'API Google Agenda :
   - en haut de la page, vérifie que le projet `mon-qg` est bien sélectionné ;
   - menu ☰ en haut à gauche → **APIs & Services** → **Library** ;
   - cherche « Google Calendar API » → clic dessus → **Enable**.
4. Indique à Google les adresses autorisées :
   - menu ☰ → **Google Auth Platform** → **Clients** → clic sur le client créé au point 2 ;
   - **Authorized JavaScript origins** → **Add URI** → `https://spec82.github.io`
     (ton pseudo GitHub en minuscules ; pas de `/` à la fin) ;
   - **Authorized redirect URIs** → **Add URI** → `https://htxcxvpjdemrfqldcray.supabase.co/auth/v1/callback`
     (ta Project URL Supabase suivie de `/auth/v1/callback` ; pas de `/` à la fin) ;
   - **Save**. Google prévient que la prise en compte peut prendre de 5 minutes à quelques heures : c'est normal.

📋 **À me donner** : l'**ID client** (il finit par `.apps.googleusercontent.com`). Il n'est pas secret.

---

## Partie D — Git sur le PC (je m'en occupe)

Git est déjà installé (version 2.56). Dès que tu m'as donné ton nom et ton adresse noreply (partie A), je lance ces réglages pour toi :

```powershell
git config --global user.name "Ton nom"
git config --global user.email "12345678+pseudo@users.noreply.github.com"
git config --global init.defaultBranch main
```

La dernière ligne nomme la branche principale `main`, comme sur GitHub.

---

## Récapitulatif : secret ou pas ?

| Info | Secret ? | Où elle ira |
| --- | --- | --- |
| Pseudo GitHub, adresse noreply | Non | Git, adresse de l'appli |
| Supabase : Project URL, clé publishable | Non | Code de l'appli (navigateur) |
| Google : ID client | Non | Réglages Supabase |
| Supabase : mot de passe de la base | 🔒 Oui | Ton gestionnaire de mots de passe |
| Supabase : clé secret / service_role | 🔒 Oui | Nulle part, on n'en a pas besoin dans le code |
| Google : secret du client (JSON) | 🔒 Oui | Réglages Supabase uniquement (étape 2) |
