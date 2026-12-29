# Suivi de fit-app

## Où on en est
Étapes 1 à 19 (29 décembre 2026) : supersets, nom d'un exercice créé, poids au demi-kilo, « 2 × » pour deux haltères. La suite se développe dans le dépôt fit-app-v2 ; ici, seulement ce que le propriétaire demande. Prochaine étape : les retours du propriétaire après de vraies séances (son, fluidité de la 3D, écran qui reste allumé, partage).

## Étapes
| N° | Contenu | État |
| --- | --- | --- |
| 1 | Socle : 4 écrans, installation, hors ligne, publication | en ligne |
| 2 | Les 5 questions (objectif, niveau, lieu et matériel, jours, durée) et la sauvegarde JSON | en ligne |
| 3 | Exercices et programme : proposition prête, puis tout est modifiable | en ligne |
| 4 | Séance en mode Libre : poids, répétitions, repos, bips | en ligne |
| 5 | Séance en mode Guidé avec le personnage 3D | en ligne |
| 6 | Historique modifiable et progrès (charge, volume, records) | en ligne |
| 7 | Progression : charge proposée, reprise après une absence, bilan tous les deux mois | en ligne |
| 8 | Salle : points, étoiles, boutique | en ligne |
| 9 | Mur des champions | en ligne |
| 10 | Animations : squat barre, développé couché, soulevé de terre, tractions, rowing haltères, fentes | en ligne |
| 11 | Les 46 exercices du catalogue animés, durées et distances comprises | en ligne |
| 12 | Retouches selon les retours | en ligne |
| 13 | Machines à la maison, cardio en minutes, semaine type, jour raté, mois, séances sur mesure | en ligne |
| 14 | Plusieurs programmes, semaine dans Ma salle, salle tournante, trois objectifs | en ligne |
| 15 | Interface refaite : barre fixe, retour partout, panneaux, contours, moins de texte, police Inter | en ligne |
| 16 | Programme Hyrox (libre ou avec une date, paliers) et dessins des 53 exercices | en ligne |
| 17 | Course Hyrox complète, chronométrée étape par étape | en ligne |
| 18 | Poids dans le programme ; âge, taille et poids dans le personnage ; courbe du poids par semaine, mois et année | en ligne |
| 19 | Supersets, nom modifiable, demi-kilo, un ou deux poids | en ligne |
| 20 | Essai : programme prêt « Chest, Back, Leg » | à essayer |

Exercices animés : squat haltères, squat au poids du corps, pompes, gainage. Les autres s'ajoutent par petits groupes.

## Décisions
- 4 écrans : Ma salle, Programme, Progrès, Moi.
- Interface refaite (demande du 28 décembre 2026, étape 15) : règles dans CLAUDE.md, « Interface ». Le chemin : la liste des programmes, puis un programme, puis une séance. Le bouton jaune du programme lance la séance du jour ; une autre séance se lance en l'ouvrant.
- Hyrox (`src/donnees/hyrox.ts`, validé le 28 décembre 2026) : dans le +, une troisième entrée. Libre ou avec une date, Femmes ou Hommes, Open ou Pro, 2 à 6 jours. Ordre, distances et charges viennent de hyrox.com (« The Fitness Race », relu le 28 décembre 2026) : à revérifier à chaque saison. Le nom seulement, aucun logo.
- Semaine Hyrox : « Force », « Ateliers » (les 8, avec repos), « Course et ateliers » (quatre ateliers enchaînés sans repos, chacun après une course), et de la course facile. Jamais les mêmes muscles deux jours de suite. La course complète n'en fait pas partie : une fois par mois environ, à l'étape 17.
- Paliers Hyrox : la moitié des distances, les trois quarts, le tout en deux fois, les distances officielles. L'app propose, la personne touche « Passer ». Libre : après deux séances « Ateliers » complètes et pas « dures ». Avec une date : la montée est répartie jusqu'à la course, un palier par semaine au plus, puis la dernière semaine revient à la moitié.
- Charge officielle (`kg` d'une ligne) : proposée la première fois, puis c'est le dernier poids noté. Une distance fixe est toujours celle du programme, pas celle de la dernière séance.
- Hyrox à la maison : chaque atelier sans son matériel a un remplaçant (`sinon`), écrit « Chez toi ». Qui a « Hyrox » comme but dans Moi ne voit que cette proposition.
- Course complète (`src/donnees/course.ts`, `src/ecrans/CourseHyrox.tsx`) : dans le programme Hyrox, à part de la semaine. 16 étapes, décompte de 10 secondes, puis un chrono qui ne s'arrête jamais : quitter l'écran ou fermer l'app ne l'arrête pas. Un seul bouton, « Étape finie » ; un double toucher ne compte qu'une fois et « Revenir à l'étape d'avant » corrige sans perdre de temps. Arrêter demande une confirmation et peut garder les étapes faites.
- Temps d'une étape = heure de sa fin − heure de la fin d'avant, donc changement de place compris. Par km = total à pied ÷ kilomètres faits.
- On compare seulement des courses finies de la même catégorie, et les courses « maison » entre elles. Elle est gardée comme une séance (`course` dans la fiche), rapporte les points d'une séance, avec un seul record possible : le temps. Elle compte pour « Course et ateliers » dans la semaine, et le coach ne s'en sert pas.
- Dessins (`src/dessins.ts`, `outils/dessins/`) : tirés des mouvements 3D, donc un nouveau mouvement donne son dessin. Rond clair, même tenue pour tous, le personnage du profil. Un exercice créé par la personne reçoit une haltère.
- Retour (`src/navigation.ts`) : le bouton de l'app et celui du téléphone font la même chose. On retrouve la liste là où on l'avait laissée. Toucher l'onglet où l'on est ramène à son début.
- Quitter l'écran d'une séance la met en pause. La barre « Séance en cours » au-dessus du menu la reprend en un geste ; une série guidée coupée au milieu repart de sa préparation.
- Les objectifs chiffrés sont dans Progrès (là où on les suit) ; Moi garde les réponses aux questions et la sauvegarde. Le rythme du mode Guidé se règle au moment de commencer.
- Enseigne : une image (`public/3d/enseigne.webp`, faite par `outils/3d/enseigne.py`), pour garder sa police sur tous les téléphones.
- Le programme se crée en 5 questions, puis tout est réglable (jours, exercices, séries, repos, bips).
- Partage des rôles (28 décembre 2026) : on regarde dans Ma salle (3D et semaine), on agit dans Programme. Les séances se lancent seulement depuis Programme.
- Programmes : dix au plus, un seul utilisé. Le premier créé l'est tout de suite, les suivants quand on le demande. Mettre un programme de côté n'efface rien. Changer de programme ne rend pas « pas faits » les jours d'avant. Une copie a ses propres identifiants. Chaque geste est enregistré tout de suite, sans message.
- Le programme d'avant la version 0.13 devient « Mon programme ». L'app ne propose plus d'en refaire un quand le profil change : on en crée un nouveau à côté.
- Semaine en sept cases : une lettre par séance (dans l'ordre du programme), un symbole pour le cardio, le détail du jour dessous.
- Objectifs (`src/donnees/objectifs.ts`) : trois à la fois, choisis dans une liste (force, sans poids, cardio en minutes ou en km, poids du corps). Part faite = (aujourd'hui − départ) ÷ (cible − départ). Avis sans blocage si l'exercice n'est pas dans le programme utilisé, ou si la cible dépasse de plus de 30 % le meilleur résultat.
- Poids du corps : une pesée par jour, étape de 10 % au plus à la fois. Ni points, ni trophée, jamais dans l'image à partager.
- Salle tournante (`tourner` dans `guide.js`) : de −18° à +65°, au-delà on verrait derrière les murs. Arrêt souple aux deux bouts, élan au lâcher (sauf mouvement réduit). Rien n'est calculé au repos. L'image fixe s'affiche d'abord et reste si la 3D ne marche pas. Tout geste se teste avec un vrai toucher, pas seulement à la souris : la version 0.13.0 tournait à la souris mais pas au doigt.
- Semaine type (`src/donnees/semaine.ts`), validée le 28 décembre 2026 : on crée d'abord ses séances, puis on les pose sur les jours. La semaine se répète ; le mois sert seulement à regarder. Deux entrées : « Proposé pour moi » (séances déjà placées) ou « Vide ».
- Jour raté : « La faire » ou « La sauter ». La semaine ne se décale jamais. Une séance faite un autre jour de la même semaine compte. Le cardio d'hier n'est pas réclamé.
- Cardio : séparé des séances, une machine et une durée (5 à 180 min), distance facultative. Gardé comme une séance d'un exercice (`seance: 'cardio'`). Il continue si le téléphone se met en veille. Seul le bouton « Arrêter » l'arrête.
- Points du cardio : 5 par jour, à partir de 10 minutes. Il ne compte ni comme séance de la semaine ni pour les trophées de séances ; si la semaine n'est faite que de cardio, elle se gagne avec le cardio.
- Semaine tenue : le nombre de jours de séance posés (sinon la réponse du profil).
- Récupération : un avis si un muscle est travaillé deux jours de suite par des séances (abdos à part) ou s'il n'y a aucun jour libre. Rien n'est bloqué.
- Un programme d'avant la version 0.12 garde ses séances ; la semaine est vide et « Placer les séances pour moi » la remplit.
- Rameur, SkiErg et course existent en mètres (Hyrox) et à la durée (cardio), avec deux identifiants : les courbes ne mélangent pas mètres et minutes.
- Questions : une par écran, retour possible, tout se modifie dans Moi. Le prénom n'est pas demandé. Le personnage (femme ou homme) se choisit à la fin.
- Progression (`src/donnees/coach.ts`) : haut de la fourchette à toutes les séries prévues = +2,5 kg (haltères +1, kettlebell +2). Après « dur » : même poids. Deux séances de suite avec au moins la moitié des séries sous le minimum = −10 %. Sans aucune séance pendant 2 semaines = −10 %, 4 semaines = −20 %, arrondi au saut de poids. Sans poids : +1 répétition (+5 s), puis variante plus dure. La raison s'affiche, tout reste modifiable.
- Bilan : proposé 8 semaines après la première séance, puis après chaque réponse. Sa date reste sur le téléphone, hors sauvegarde.
- Points (`src/donnees/boutique.ts`) : recalculés depuis les séances, jamais enregistrés. 10 par séance, 1 par série, 10 par record (la première fois n'en est pas un), 20 par semaine tenue. Séance d'au moins 15 minutes et moitié des séries prévues, une seule par jour (la meilleure). Étoiles à 0, 300, 900, 2000 et 4000 points gagnés.
- Tout exercice du catalogue doit avoir son mouvement (un test le vérifie). Les mouvements plus simples sont dans `exercices.js` : deux poses clés ou plus, reliées au rythme des bips ; `con:1` si l'effort vient d'abord, `libre:1` pour une durée ou une distance. En mètres, le personnage bouge sans bips et la personne touche l'écran quand elle a fini.
- Mouvements avec matériel (`scene.js`) : `at` la répétition, `repos` la posture entre les séries, `prise` les étapes pour s'installer, `vue` le cadrage, `tire:1` si l'exercice commence par l'effort. Dans ce cas la note haute sonne au départ (`commenceParLEffort` dans `scene3d.ts`). Fentes : une répétition par jambe, en alternant.
- Trophées (`src/donnees/trophees.ts`) : recalculés depuis les séances qui rapportent des points, avec la date de la séance qui les donne. Le temps ne les retire jamais ; corriger ou supprimer une séance peut les changer. Seuls les buts précis atteints sont enregistrés, car le but peut changer ensuite.
- Partage : une image créée sur le téléphone (salle, chiffres, trophées), sans nom.
- Retours du 27 décembre 2026 (téléphone Android, 385 px de large) : Ma salle tient sur un écran (l'image prend la place qui reste) ; en Guidé, rien ne part avant « C'est parti » quand on choisit le premier poids ; bandeau de mise à jour plus petit ; « Tout effacer » dans Moi, avec écran de confirmation et sauvegarde proposée.
- Boutique : prix fixes, prix payé gardé avec l'achat. Un achat n'est jamais retiré, même à la restauration ; « Annuler » reste possible 15 secondes. Identifiants des articles : ne jamais les changer.
- Ma salle est une image refaite par la 3D après un achat, puis gardée sur le téléphone, hors sauvegarde (changer `VERSION_IMAGE` si la 3D de la salle change). Nouvel objet : une entrée dans `OBJETS` de `scene.js`, une dans `boutique.ts`, une image dans `public/boutique`.
- Sauvegarde : un fichier JSON (format 10 depuis l'étape 18, les anciens se relisent). À la restauration, l'app montre le contenu et demande confirmation avant de remplacer.
- iPhone : l'app installée n'a pas les mêmes données que Safari. L'app conseille donc de l'installer avant de répondre.
- Repos par défaut, gros / petits exercices : force 3 min / 2 min, muscle 2 min / 1 min 15, forme 1 min 15 / 45 s, Hyrox selon l'épreuve / 45 s. Réglable pour le programme, pour un exercice, et pendant la séance (−15 s / +15 s).
- Séances proposées : 2 jours, corps entier A et B ; 3 jours, corps entier A, B, C pour un débutant, sinon Pousser, Tirer, Jambes ; 4 jours, Haut et Bas deux fois ; 5 jours, Pousser, Tirer, Jambes, Haut, Bas ; 6 jours, Pousser, Tirer, Jambes deux fois. Hyrox : une partie des séances devient « Course et ateliers ».
- Séries × répétitions, gros / petits exercices : force 4 × 4 à 6 / 3 × 8 à 10, muscle 3 × 8 à 12 / 3 × 10 à 15, forme 3 × 10 à 15 / 2 × 12 à 15, Hyrox 3 × 8 à 12 / 3 × 12 à 15. Débutant : une série de moins. Exercice sans poids à ajouter : 8 à 15 répétitions.
- Nombre d'exercices : 3 en 30 min, 5 en 45, 6 en 60, 8 en 75, moins si les repos sont longs.
- Durée estimée = 8 min d'échauffement + pour chaque exercice : séries × effort (3,5 s par répétition) + repos entre les séries + 2 min d'installation.
- Le message « Annuler » disparaissait parfois aussitôt, quand l'écran changeait juste après le geste : l'heure du message est maintenant notée tout de suite (0.17.1).
- Une suppression ou un remplacement s'annule pendant 8 secondes, sans demande de confirmation.
- Les identifiants des exercices (`src/donnees/exercices.ts`) ne changent jamais.
- Séance : « Commencer » propose la séance qui suit la dernière faite, dans l'ordre du programme. Toucher l'écran termine la série et lance le repos.
- Poids dans le programme (`poids` d'une ligne, demande du 28 décembre 2026) : seulement si l'exercice se charge. L'écran montre toujours ce que la séance proposera (`poidsPropose`, un test compare les deux pour tous les exercices). `kg` reste réservé à la charge officielle Hyrox.
- Premier poids d'un exercice jamais fait (`DEPART` dans `coach.ts`) : une part du poids du corps, 80 kg comptés au plus, arrondie vers le bas. Ce sont des estimations prudentes, les mêmes pour tous ; la formule s'affiche, et en Guidé l'app attend « C'est parti ».
- Âge : facultatif, il avance tout seul sans date de naissance. Avant 18 ans et dès 65 ans : 10 à 15 répétitions dans un nouveau programme (repères de l'ACSM pour les jeunes, de la NSCA pour les plus de 65 ans) et un premier poids 30 % plus léger. Un programme déjà créé ne change pas.
- Taille : facultative. Elle ne change pas les séances ; elle évite un objectif de poids trop bas (18,5 kg par mètre carré, repère de l'OMS pour l'adulte). Avant 18 ans, pas d'objectif de perte de poids. Ce chiffre n'est jamais montré comme une note.
- Page « Poids » (`src/ecrans/Poids.tsx`) : une seule, ouverte depuis le personnage ou depuis l'objectif « Poids du corps ». Semaine, mois : un point par pesée ; année : la moyenne de chaque mois. L'échelle fait au moins 2 kg. Une pesée se corrige ou s'enlève.
- Un nombre impossible tapé à la main est ignoré, il ne devient plus le maximum. Un exercice mis à la place d'un atelier Hyrox ne garde plus sa charge officielle.
- Boutons − et + du poids : 0,5 kg par toucher, doigt maintenu : kilo par kilo (demande du 29 décembre 2026, remplace le pas de 1 kg). La charge proposée par la progression garde ses propres sauts (+2,5 kg à la barre).
- Superset (`groupe` d'une ligne) : deux ou trois exercices voisins, une série de chacun puis le repos. Se crée dans le panneau d'un exercice ; ceux qu'on choisit viennent se placer à côté. Mêmes tours et même repos pour tout le groupe. `regrouper` remet en ordre après chaque changement ; un groupe abîmé redevient des exercices normaux. Pendant le repos, on corrige chaque exercice du tour. « 1 série » ajoute un tour entier.
- Programme prêt (`src/donnees/pret.ts`, essai demandé le 29 décembre 2026) : trois séances en supersets, 4 × 8 à 12, repos 75 s, sans jours ni poids. On l'ajoute par le +, rien n'arrive tout seul. Ses 19 exercices sont ajoutés comme des exercices créés par la personne : ni dessin ni 3D, et fit-app-v2 sait les lire. Pas de vrai drop set, et les avant-bras sont rangés dans « Biceps ».
- Un ou deux poids (`deux`) : pastille « 1 × » / « 2 × » à côté de « Poids », pour les haltères, les kettlebells et les exercices créés sans barre. Le poids noté reste celui d'un seul haltère ; seul le volume compte les deux. Les séances déjà faites ne changent pas.
- Nom d'un exercice créé : le crayon à côté de son titre. Il change aussi dans les séances déjà faites ; les courbes suivent l'identifiant, donc rien ne se perd.
- La sauvegarde reste au format 10 : `deux` et `groupe` sont facultatifs, et fit-app-v2 refuse un format plus récent. Ne pas l'augmenter sans changer fit-app-v2 d'abord.
- Valeurs préremplies : le poids de la série précédente du jour, sinon le poids choisi dans le programme s'il a été changé depuis la dernière fois, sinon la progression, sinon la dernière fois, sinon la charge officielle Hyrox, sinon un départ prudent ; les répétitions de la même série la dernière fois.
- Exercice en secondes : un toucher lance 5 s de mise en place, puis le chronomètre ; un autre l'arrête et note la durée.
- Bips du repos : à 10 s de la fin, puis 3, 2, 1 et la fin. Ils laissent jouer la musique ; sur iPhone, le mode silencieux les coupe.
- Écran de repos refait (retour du 28 décembre 2026) : « Continuer » passait pour un bouton d'enregistrement alors qu'il sautait la pause. Maintenant la carte dit « Série 1 notée » avec une coche, on corrige si besoin, et la suite part toute seule. En bas, trois gestes ensemble : −15 s, « Passer le repos », +15 s, pareils en Libre et en Guidé.
- La séance ouverte est enregistrée à chaque geste, avec des dates : le repos continue même si l'app se ferme.
- Remplacer pendant la séance ne vaut que pour ce jour-là. « Refaire la dernière série » corrige un toucher trop tôt.
- Mode Guidé : 8 s de préparation, un bip par répétition (3 s, réglable de 2 à 5 s), jusqu'au maximum prévu, puis le repos et la suite. Toucher l'écran arrête la série et note les répétitions terminées. Une distance (course) se termine toujours en touchant l'écran.
- Guidé : à la première série avec poids, l'app attend qu'on choisisse le poids. Si on quitte l'app pendant une série, elle se met en pause et la série recommence.
- three.js accepté le 27 décembre 2026.
- Progrès : la liste des séances et un suivi par exercice. Chaque série se corrige ou s'enlève, une séance se supprime ; « Annuler » reste 8 secondes.
- Courbes : poids le plus lourd, volume et force estimée ; sans poids, meilleure série et total. Force estimée = poids × (1 + répétitions ÷ 30), et le poids lui-même pour une seule répétition.
- But précis : la meilleure série faite (tractions, pompes, gainage) ou le poids le plus lourd soulevé (squat, développé couché, soulevé de terre).
- Volume = poids noté × répétitions (× 2 avec deux haltères). Durée : une absence de plus de 15 minutes ne compte que 15 minutes.
- Restaurer une sauvegarde remplace le profil et le programme, mais ajoute les séances sans en effacer.
- Base de données version 2 : fiches « seances ». Sauvegarde format 3.
- Progression : fourchette de répétitions (par exemple 8 à 12). Haut de la fourchette atteint partout : +2,5 kg proposés. Deux échecs de suite : allègement proposé. Sans matériel : plus de répétitions, puis une variante plus dure.
- Fin de séance : une question, « facile, juste ou dur ? ».
- Bips : validés le 27 décembre 2026. Mode Libre par défaut, mode Guidé au choix, voix en option.
- Le personnage est dans la salle dès le départ (28 décembre 2026), en tenue noire : `salle-homme.webp` et `salle-femme.webp`, à refaire si la 3D de la salle change. Les objets s'ajoutent avec les points.
- Enseigne : deux fois plus grande sur la page Ma salle seulement (demande du 28 décembre 2026), au-dessus de la tête du personnage. Taille normale pendant les séances.
- Personnage : il suit le déroulement de la séance. Peau mate, sans brillance.
- Salle : vide au départ. Les points viennent des séries réellement faites. Une séance trop rapide est gardée, sans points. Pas de hasard, pas d'argent réel, rien ne se perd.
- Ni montre connectée, ni IA, ni compte, ni serveur.

## Journal
- 27 décembre 2026 : parcours utilisateur et rendu 3D validés, lancement du développement, étape 1.

- 27 décembre 2026 : étapes 1 à 12 en ligne.
- 28 décembre 2026 : étape 13, version 0.12.0, puis étape 14, version 0.13.0, puis étape 15, version 0.14.0, puis étape 16, version 0.15.0, puis étape 17, version 0.16.0, puis étape 18, version 0.17.0, puis contrastes et écran de repos, version 0.17.1.
- 29 décembre 2026 : étape 19, version 0.18.0, puis étape 20, version 0.19.0.

## Idées
- Courbe du temps total et de l'allure au kilomètre d'une course Hyrox à l'autre ; trophée pour une course finie.
- Compte à rebours pour un autre événement que Hyrox (semi-marathon, compétition).
- Image de sa salle à partager avec ses amis.
- Expression du visage pendant l'effort.
- Réglage « forcer les bips » en mode silencieux (coupe la musique sur iPhone).
