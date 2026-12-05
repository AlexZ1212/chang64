# Ce qui est codé, et ce qui reste (chapitres 28 à 31)

## Fait (05/12, français et anglais)
- `src/chemin/attaque.json`, `bonnespieces.json`, `faiblesses.json`, `prophylaxie.json`, écrits par `fabrique.js` depuis `textes.js`, `releve.json` et `langues/en.txt`.
  Notation comme en Stratégie : `aussi` vient de `textes.js` (relevé à la profondeur 20), `fautes` du relevé, avec la règle de la Stratégie (1,6 pion de moins que le meilleur coup, et les Blancs perdent ou le coup est au moins 1 pion sous le meilleur coup refusé).
  Motif proposé sous chaque boss : « Quiet move », comme en Stratégie.
- `plan.json` : les quatre chapitres derrière `intermediaire`, section « milieu » (de `attaque`). La phrase « À venir » ne change pas (penser avant de jouer).
- Cinq badges (`badges-catalogue.js`, `badges-medailles.json` depuis `design/badges/symboles.json`, `badges-textes/en.json`). `CHEMIN_SECTION_BADGE` : « Bâtisseur » au rang 6.
- Nouveauté en tête de `nouveautes.json` (français et anglais).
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

## Reste
- Les 8 autres langues, après la relecture d'Alexandre : `langues/<code>.txt` (une ligne par texte, ordre de `node fabrique.js --liste`), puis les badges et la nouveauté.
- 360 px dans les dix langues (`mesure_apprendre.js`), une fois les langues là.
- La suite complète, avant la publication (session principale).
