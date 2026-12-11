# Cap Master ESIG · React + Node + SQLite

## Installation

    npm install

## Développement

    npm run dev

Le front est accessible sur Vite et le serveur API sur `http://IP:8080`. Pour une démonstration locale stable, utiliser le script :

    ./run.sh

Adresses affichées :

- Jeu : `http://IP:8080/`
- Stand : `http://IP:8080/#stand`

## Déploiement sur Vercel

1. Installer l’intégration Neon pour PostgreSQL depuis le tableau de bord Vercel du projet.
2. Vérifier que la variable `DATABASE_URL` est disponible dans les environnements Production, Preview et Development.
3. Ajouter `STAND_PIN` avec le code privé du stand.
4. Déployer : `npm run deploy:vercel`.

Sans `DATABASE_URL`, l’application affiche le quiz mais les statistiques, contacts et page Stand ne peuvent pas être enregistrés.

## Configuration avant la foire

Le code Stand par défaut est `esig2026`. Le remplacer au lancement :

    STAND_PIN='nouveau-code' ./run.sh

Les informations communiquées par l’ESIG sont centralisées dans `server/config.js` : 100 000 FCFA de frais d’inscription, 650 000 FCFA de scolarité en Master 1, rentrée du Master 1 le 14 décembre 2026 et début des cours à 18 h 00. Les modalités de paiement et autres conditions restent à confirmer par l’ESIG.

## Données

En local, SQLite crée automatiquement `data/capmaster.sqlite`. Sur Vercel, les données sont stockées dans PostgreSQL via Neon ; les tables sont créées automatiquement au premier appel à l’API.

## Logique du jeu

Le jeu dispose d'une banque de dix questions de préférences générales avec trois réponses chacune. À chaque partie, cinq questions sont tirées au hasard et les trois réponses sont mélangées. Un score normalisé propose trois pistes à explorer, avec les réponses qui les ont fait ressortir. Le visiteur choisit lui-même celle qu'il souhaite discuter avec l'équipe ; ce choix et les deux alternatives sont conservés avec son accord.

Le résultat est un point de départ pour la discussion, pas un test d'aptitude ni une orientation garantie. Le visiteur peut demander un échange de 10 minutes avec l'équipe. Les contenus de cours, conditions d'admission, modalités de paiement et débouchés doivent être expliqués et confirmés par l'ESIG.

La page Stand permet :

- le suivi des résultats affichés, des pistes choisies, des contacts consentis, du taux de conversion et des rappels en attente ;
- la recherche par prénom, code, numéro, frein ou filière, avec filtre de statut ;
- la lecture des freins exprimés et du parcours de visite ;
- le suivi par statut ;
- l’ouverture WhatsApp avec message prérempli ;
- la suppression totale avant ou après la foire.

## Réinitialisation

Avant toute démonstration ou utilisation réelle :

1. ouvrir `http://IP:8080/#stand` ;
2. saisir le code équipe ;
3. cliquer sur « Vider toutes les données » après avoir confirmé qu’il ne reste aucune donnée utile.
