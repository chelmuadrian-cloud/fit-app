# fit-app : consignes de travail

Lire `docs/SUIVI.md` au début de chaque séance, dire en 3 lignes où on en est et proposer la suite.

## Règles
- Répondre en français, court et concret : ce qui a changé, comment tester.
- Petites étapes : une branche et une pull request par étape. Ne fusionner qu'avec l'accord du propriétaire.
- Tests et build verts avant de demander un essai.
- Dépôt public : aucune donnée personnelle, aucun mot de passe ni clé, exemples fictifs seulement.
- Ne jamais perdre une séance : tout changement du format des données a une migration testée.
- Ne pas ajouter de fonction non demandée : la noter dans « Idées » du suivi.
- Demander avant d'ajouter une dépendance importante ou un service payant.

## Technique
- React, TypeScript, Vite, Vitest. PWA pensée pour le téléphone, utilisable hors ligne.
- Données dans IndexedDB, base « fit-app », sans compte ni serveur. Export et import en JSON.
- Publication par GitHub Actions sous `/fit-app/` quand `main` change.
- Le domaine est partagé : caches préfixés `fit-app-`, service worker limité à `/fit-app/`, ne jamais toucher aux données d'une autre app.

## Interface
- Français, kg, une main, gros boutons, peu de saisie, dernières valeurs préremplies, mode sombre.
- Couleurs : bleu nuit `#11283E` et `#0B1F33`, turquoise `#3FD6CD`, jaune plein `#FFD21F`. Titres Instrument Sans, texte DM Sans.
- Mise en page : bords alignés, 18 px entre les blocs, cartes arrondies à 16 px, commandes à 14 px, zones à toucher de 48 px au moins. Vérifier en 390 et 320 px de large.
- Enseigne de la salle : drapeau à damier, « Outils numériques » en grand, « www.chelmu.ch ». Aucun nom de personne, aucun logo de marque.
- Un texte affiché pendant un mouvement reste fixe : pas de consigne qui change à chaque phase.

## Contenu sportif
- Les calculs affichent leur formule. Les charges proposées restent modifiables. Pas de conseil médical.
