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
- 3D dans `public/3d`, écrite à la main et chargée à la première séance guidée : `moteur.js` (corps, peau, vêtements), `scene.js` (salle, grands mouvements), `exercices.js` (les autres mouvements), `guide.js` (le personnage suit la séance), `corps.js` (fabriqué par `outils/3d/corps.py`). Un nouvel exercice animé : un `mv('x', …)` dans `exercices.js`, puis une ligne dans `src/scene3d.ts`, son nom à la fin de `DESSINS` dans `src/dessins.ts`, et `python3 outils/dessins/dessiner.py` pour refaire les dessins.
- La 3D a son propre cache : une mise à jour ne la retélécharge que si elle change.
- Le domaine est partagé : caches préfixés `fit-app-`, service worker limité à `/fit-app/`, ne jamais toucher aux données d'une autre app.

## Interface
- Français, kg, une main, gros boutons, peu de saisie, dernières valeurs préremplies, mode sombre.
- Couleurs : bleu nuit `#11283E` et `#0B1F33`, turquoise `#3FD6CD`, jaune plein `#FFD21F`. Police Inter partout (Instrument Sans seulement sur l'enseigne).
- Comme une app, pas comme une page : la barre du haut ne bouge jamais (retour à gauche, titre au milieu, une action à droite), l'action principale est un bouton jaune fixe en bas, seule la liste défile. Composants dans `src/ecrans/Cadre.tsx` (`Ecran`, `Feuille`, `Segments`, `Compteur`, `Ligne`).
- Un réglage s'ouvre dans un panneau qui monte du bas : fermé par « OK », en le tirant, en touchant à côté ou avec le retour du téléphone. « OK » si c'est déjà enregistré, une croix si rien n'est fait tant qu'on n'a pas touché le bouton jaune.
- Contraste : 4,5 au moins pour un texte, 3 pour un contour (`src/contraste.test.ts`). Sur turquoise ou jaune, le texte est bleu nuit, jamais jaune ni gris.
- Le bouton jaune ne doit pas laisser croire qu'il valide autre chose que ce qu'il fait. Pas de bouton jaune pendant le repos.
- Une fonction = un seul bouton. Un seul bouton jaune plein par écran. Tout ce qui se touche a un contour. Turquoise = choisi.
- Peu de texte. On ne dit pas « enregistré » ; un message ne sert qu'à annuler (enlever, supprimer, remplacer, sauter).
- Mise en page : bords à 16 px, 12 à 14 px entre les blocs, cartes arrondies à 16 px, zones à toucher de 44 px au moins. Vérifier en 385 × 752 et 320 × 568, avec de vrais touchers.
- Enseigne de la salle : drapeau à damier, « Outils numériques » en grand, « www.chelmu.ch ». Aucun nom de personne, aucun logo de marque.
- Un texte affiché pendant un mouvement reste fixe : pas de consigne qui change à chaque phase.

## Contenu sportif
- Les calculs affichent leur formule. Les charges proposées restent modifiables. Pas de conseil médical.
