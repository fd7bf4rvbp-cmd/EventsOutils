# ArchiEvents — instance indépendante

Ce dossier constitue le site **ArchiEvents** autonome, préparé pour son propre dépôt GitHub et sa propre instance Supabase.

## Ressources
- Projet Supabase dédié : `toqnidczajixnrgpqpda` (région `eu-west-1`).
- Hébergement cible : `https://fd7bf4rvbp-cmd.github.io/ArchiEvents/`.
- Dépôt cible : `fd7bf4rvbp-cmd/ArchiEvents`.
- Les clés `sb_publishable_...` dans `index.html` sont publiques ; ne jamais y mettre de clé secrète `service_role`.
- Le site fonctionne avec `index.html`, `formats.js`, `mobile.css`, `manifest.webmanifest`, `icon.svg`, `icon-180.png`.

## Publication GitHub
1. Créer sur GitHub un **nouveau dépôt public** nommé exactement `ArchiEvents`.
2. Mettre **les fichiers de cette branche** à la racine du nouveau dépôt.
3. Dans les paramètres du nouveau dépôt, rubrique Pages, choisir **Deploy from a branch**, `main`, dossier `/(root)`.
4. Ouvrir `https://fd7bf4rvbp-cmd.github.io/ArchiEvents/` une fois la publication disponible.

## Authentification indépendante
1. Dans Supabase, ouvrir le projet **ArchiEvents** (`toqnidczajixnrgpqpda`) > **Authentication > URL Configuration**.
2. Renseigner Site URL = `https://fd7bf4rvbp-cmd.github.io/ArchiEvents/`.
3. Ajouter exactement cette adresse aux **Redirect URLs**.
4. Dans **Authentication > Users**, choisir **Add user > Send invitation** pour la première adresse administrateur préautorisée.
5. Le clic sur l'invitation confirme l'adresse, crée le profil **Administrateur** dans la nouvelle base, puis permet de définir un nouveau mot de passe et d'activer Authenticator.
6. Les éditeurs sont ensuite invités depuis l'onglet Administration de l'application.

L'ancienne connexion EventBoard ne permet pas de se connecter ici. Le mot de passe du nouveau compte doit être défini lors de l'invitation.

## Projets et données
La nouvelle base est vide et ne contient aucune table EventBoard. L'ancien projet ArchiEvents identifié dans le projet Supabase partagé est un synoptique vierge ; il reste inchangé dans l'ancien projet. Vous pouvez l'exporter en JSON, puis l'importer sur ce site si nécessaire.

Ne pas supprimer l'ancien dossier `EventsOutils/ae` ni son projet Supabase avant confirmation du fonctionnement du nouveau site.

## Sécurité
- RLS sur toutes les tables `archi_*`.
- Authenticator obligatoire pour les administrateurs, facultatif pour les éditeurs.
- Chaque utilisateur ne voit que ses projets et ceux explicitement partagés.
- Partages lecture seule ou modification, révocables par le propriétaire.
- Fonctions `archi-admin` et `archi-share` déployées dans le nouveau projet.
