# Ce qui est codé, et ce qui reste (chapitres 28 à 31)

## Fait (05/12, dix langues)
- `src/chemin/attaque.json`, `bonnespieces.json`, `faiblesses.json`, `prophylaxie.json`, écrits par `fabrique.js` depuis `textes.js`, `releve.json` et `langues/<code>.txt`.
  Notation comme en Stratégie : `aussi` vient de `textes.js` (relevé à la profondeur 20), `fautes` du relevé, avec la règle de la Stratégie (1,6 pion de moins que le meilleur coup, et les Blancs perdent ou le coup est au moins 1 pion sous le meilleur coup refusé).
  Motif proposé sous chaque boss : « Quiet move », comme en Stratégie.
- `plan.json` : les quatre chapitres derrière `intermediaire`, section « milieu » (de `attaque`). La phrase « À venir » ne change pas (penser avant de jouer).
- Cinq badges (`badges-catalogue.js`, `badges-medailles.json` depuis `design/badges/symboles.json`, `badges-textes/`, dix langues). `CHEMIN_SECTION_BADGE` : « Bâtisseur » au rang 6.
- Nouveauté en tête de `nouveautes.json` (dix langues).
- `CHAPITRES_CONNUS` (`functions/api/groupe/regles.js`, fonctions du site, pas le Worker).
- Tests : `check_chemin_milieu.js` (chaque coup de chaque exercice joué dans la page, les boss), `check_chemin_positions.js` (boss 28 au niveau 4 sans cavalier, boss 29 à 31 : une partie déjà commencée, Stockfish entre +0,8 et +3 ; `CHEMIN_SEUL=attaque,...` pour ne relire que ces chapitres), `check_badges_apprendre.js` et `check_petits_points_2811.js` (315 badges visibles).

## Ce que le contrôle par Stockfish a changé (05/12)
- Le test rejuge un doute à la profondeur 17, puis, s'il reste, à la profondeur 20 (celle du relevé), et le fait aussi pour les coups acceptés. Sans changement pour les chapitres qui passaient déjà.
- 28.1.2 : à la profondeur 20, coup par coup, Dame g4 (-0,35), Dame h5 (-0,37) et Dame f4 (-0,44) se valent. Dame g4 et Dame f4 sont acceptées aussi (« Bon coup aussi », avec l'idée de la leçon). Le texte ne change pas.
- 28.3.1 : b4 refait à la profondeur 20 (-2,39) : c'est une faute.
- Les quatre boss disent « Boss battu. » (réponse d'Alexandre).

## À la fusion avec les autres sections
- Les chapitres 25 à 27 (penser) viennent avant : dans `plan.json`, mettre `attaque` à `prophylaxie` après eux, et décaler `CHEMIN_SECTION_BADGE` (« Bâtisseur » au rang 7, penser au rang 6).
- Finales avancées (32 à 35) et Autour de l'échiquier (39 à 41) touchent les mêmes lignes : `plan.json`, `CHEMIN_SECTION_BADGE`, `CHAPITRES_CONNUS`, `badges-catalogue.js`, `badges-medailles.json`, `badges-textes/en.json`, `nouveautes.json`, les totaux de badges des deux tests, `check_chemin_positions.js` (tables des boss). Additionner les deux côtés.
- Le test « métal » de `check_badges_apprendre.js` suit l'ordre du chemin : à refaire après la fusion.

## Les dix langues (05/12, après la relecture d'Alexandre de 28 à 31)
- `langues/<code>.txt` pour es, pt, de, ru, it, tr, pl, id : chaque ligne cite les mêmes cases que le français (`fabrique.js` s'arrête sinon). En russe et en polonais, pas de passé qui dirait le genre du joueur.
- Cinq badges et la nouveauté dans les dix langues. En allemand, « Bâtisseur » est « Erbauer » : « Baumeister » existait déjà.
- La nouveauté est datée du 05/12 : à redater au jour de la publication.

## Contrôles du 05/12
- 360 x 780 dans les dix langues (`mesure-360.js`, port 8071) : 1 810 écrans (posé, il y a mieux, faute, bon coup aussi, réussi, boss), rien ne déborde.
- `check_chemin_positions.js` (`CHEMIN_SEUL` sur les quatre chapitres, textes de tout le chemin) : 532 OK, 0 FAIL.
- `check_traductions` 130 OK, `check_chemin_sections` 43 OK, `check_poids_script` 43 OK (page allemande sous 500 000 caractères).
- Boss : positions et niveaux inchangés depuis le réglage (`boss-joues.js`, tableau de `plan.md`), pas rejoués de nouveau.

## Reste
- La fusion avec les autres sections (voir plus haut), puis la suite complète, par la session principale.

## Réunion avec Penser avant de jouer (05/12, commit 0d118313c)
- Penser (25-27, 3a1fe96a0) fusionné AVANT le Milieu : plan 25-27 puis 28-31, CHEMIN_SECTION_BADGE 6 = penser_fini, 7 = milieu_fini ; « À venir » = les finales avancées (10 langues).
- Badges : 43 « apprendre », 319 visibles ; métaux 25-26 argent, 27 or, 28-30 argent, 31 or. `\u00ad` gardé écrit en clair dans les badges-textes.
- Tests : badges_apprendre 218, sections 43, progression 224, penser 279, milieu 339, petits_points 87, noms_badges_cartes 39, traductions 130, positions (7 chapitres) 860, poids 43 (page allemande 479 729), tous à 0 FAIL.
