# Nous deux 💞

Appli de couple : compteur, humeurs, situation en emojis, messagerie (texte, photos, vidéos, messages vidéo, **vocaux**), question du jour, listes, album photo.
Hébergée gratuitement sur **GitHub Pages**, données synchronisées avec **Supabase** (offre gratuite).

## Installation (environ 15 minutes, une seule fois)

### 1. Créer la base de données (Supabase)
1. Va sur https://supabase.com, crée un compte, puis **New project** (offre gratuite). Choisis une région en Europe.
2. **Authentication > Sign In / Providers** : active **Allow anonymous sign-ins**, puis enregistre.
3. **SQL Editor > New query** : colle tout le contenu de `supabase.sql`, puis **Run**.
4. **Project Settings > API** (ou **Data API / API Keys**) : copie le **Project URL** et la clé **anon** (ou **publishable**).
5. Ouvre `config.js` et remplace les deux valeurs `COLLE_ICI…` par ces deux valeurs.

> La clé « anon » est faite pour être publique : les règles de sécurité du script SQL protègent vos données. Ne mets **jamais** la clé `service_role` dans ce fichier.

### 2. Mettre l'appli en ligne (GitHub Pages)
1. Sur GitHub : **New repository**, nom `nous-deux`, **Public**.
2. **Add file > Upload files** : envoie tous les fichiers de ce dossier (sauf ce README si tu veux), puis **Commit changes**.
3. **Settings > Pages** : Source **Deploy from a branch**, branche **main**, dossier **/ (root)**, puis **Save**.
4. Après 1 à 2 minutes, l'appli est sur : `https://TON-PSEUDO.github.io/nous-deux/`

### 3. L'installer sur vos téléphones
1. Ouvre le lien dans **Safari** (iPhone) ou **Chrome** (Android).
2. **iPhone** : bouton Partager, puis **Sur l'écran d'accueil**. **Android** : menu ⋮, puis **Installer l'appli** ou **Ajouter à l'écran d'accueil**.
3. Ouvre l'appli **depuis l'icône**, puis touche **Créer notre espace** : un code secret s'affiche.
4. Ta copine installe l'appli de la même façon, touche **Rejoindre** et entre le code.

> Sur iPhone, l'appli installée a sa propre mémoire. Fais donc « Créer » ou « Rejoindre » **depuis l'icône**, pas depuis Safari.

## Bon à savoir
- Garde le code secret : toute personne qui l'a peut entrer dans votre espace.
- Offre gratuite Supabase : 500 Mo de données et 1 Go de photos, vidéos et vocaux. 50 Mo maximum par fichier.
- Un projet Supabase gratuit se met en pause après 7 jours sans aucune utilisation. Il suffit de le relancer depuis le site.
- Pour modifier l'appli, modifie les fichiers sur GitHub. Le site se met à jour tout seul en 1 à 2 minutes.
