# Ce qui reste à faire (chapitres 32 à 35, Finales avancées)

## Réponses d'Alexandre (QCM du 05/12)
A partout, sauf la question 4 : boss au niveau 3 (et non 4) pour les quatre chapitres. Une nulle compte comme une défaite, comme dans les Finales.

## Fait
- `src/chemin/tours.json`, `pionpasse.json`, `damepion.json`, `matsrares.json`, écrits par `fabrique.js` depuis `textes.js` et `langues/<code>.txt` : les 10 langues (193 textes chacune, mêmes cases citées, 0 alerte).
- `plan.json` : les quatre chapitres et la section « Finales avancées » (`finales5`, départ `tours`).
- Badges : cinq lignes au catalogue, cinq médailles (calées par `ajuster.js`, aucun contact), textes dans les 10 langues ; « Fin connaisseur » au rang de section 6 (`CHEMIN_SECTION_BADGE`).
- `CHAPITRES_CONNUS` (`functions/api/groupe/regles.js`) : les quatre chapitres. Rien de déployé.
- Nouveauté en tête de `nouveautes.json` (10 langues).
- Test `check_chemin_positions.js` :
  - nouvelle règle pour les finales où presque tout gagne (champ `gagneTout`, lu seulement par le test) : un coup accepté garde le gain, une faute ne gagne plus, tout autre coup gagne encore ; un doute est rejugé à la profondeur 17 ;
  - deux fous (champ `mur`) : calcul exact du mur le plus serré et des coups qui perdent un fou ou font pat (`tests/outils/finales_fous.js`) ;
  - « tout autre coup est nettement moins bon » rejuge la solution à la profondeur 17 quand un doute l'est (32.1.2 : 0,65 à la profondeur 12, 1,5 à la 20). Cela ne fait que relâcher : contrôle complet refait, aucun autre chapitre ne change ;
  - `CHEMIN_SEUL=tours,damepion` pour ne contrôler que quelques chapitres ;
  - boss des quatre chapitres dans `BOSS_FINALE`, niveau 3.
- Tests de badges : 39 badges, 315 visibles, métal des chapitres 32 à 35.

## Contrôles du 05/12
- `verifie.js` : 928 points, aucun échec.
- `check_chemin_positions.js` en entier : 2 698 OK ; seul échec : les 8 langues pas encore traduites. Puis 34.4 refait seul : aucun autre échec.
- 360 px en français et en anglais (`mesure-360.js`, site construit) : 294 écrans, rien ne déborde.
- `check_chemin_finales`, `check_chemin_defendre`, `check_chemin_progression`, `check_groupes_serveur` : aucun échec. `check_badges_apprendre` et `check_chemin_sections` : seuls échecs, les 8 langues.

Retouches faites pendant ces contrôles (Stockfish à faible profondeur, celle du test, voit autrement que la profondeur 20) :
- 32.3.2 : solution et « aussi » échangés (g6h7 et g6h6 se valent).
- 32.4.1 : a8f8 accepté aussi (même piège).
- 34.1.1 : quatre coups acceptés au plus (h8h3 donne « il y a mieux »).
- 34.4.1 et 34.4.2 : seul le pas de roi le plus rapide est accepté ; les autres coups qui gagnent donnent « il y a mieux ».
- Boss 33 : roi blanc en e4 au lieu de f3 (Stockfish, profondeur 18 : 3,9 pions au lieu de 3,4 ; le test en demande 3,5).

## Contrôles des 10 langues (05/12, après la validation du français)
- `fabrique.js` : 193 textes, 0 alerte.
- Site construit : page allemande de 479 729 caractères (plafond 500 000).
- 360 px dans les 10 langues (`mesure-360.js`) : 1 460 écrans, rien ne déborde.
- `check_chemin_positions.js` en entier : 2 700 OK, 0 échec.
- `check_badges_apprendre` 211 OK, `check_chemin_sections` 43 OK, `check_petits_points_2811` 87 OK, `check_chemin_finales` 182 OK, `check_chemin_progression` 221 OK : aucun échec.

## Parties de boss au niveau 3
Le joueur est l'ordinateur du site, 8 parties par cas (`boss-joues.js`). Pas de livre, pas de pendule.

| Boss | Joueur | Victoires | Nulles | Défaites |
|---|---|---|---|---|
| 32, deux pions de plus | niveau 2 | 3 | 5 | 0 |
| 32 | niveau 3 | 8 | 0 | 0 |
| 33, trois pions contre deux | niveau 2 | 1 | 0 | 7 |
| 33 | niveau 3 | 8 | 0 | 0 |
| 34, dame contre pion | niveau 2 | 5 | 3 | 0 |
| 34 | niveau 3 | 0 | 8 | 0 |
| 35, deux fous | niveau 2 | 0 | 8 | 0 |
| 35 | niveau 3 | 0 | 8 | 0 |

Aux boss 34 et 35, les nulles viennent du joueur, pas du boss : l'ordinateur du site ne connaît pas la méthode (approcher son roi, faire le mur) et atteint la règle des 50 coups. Le boss ne peut rien faire d'autre que se défendre. C'est ce que la leçon apprend ; un joueur qui l'a suivie gagne. Le boss 35 reste le plus dur.
Anciennes parties au niveau 4 : `boss-joues-niveau4.log`.

## Reste
1. Français des quatre chapitres validé par Alexandre le 05/12 ; les 10 langues sont faites.
2. Réunir avec les sections des chapitres 25 à 31 : les quatre chapitres vont **après** eux dans `plan.json`, et « Fin connaisseur » change de rang dans `CHEMIN_SECTION_BADGE` (aujourd'hui 6). Les numéros affichés (25 à 28 aujourd'hui) deviennent alors 32 à 35. La nouveauté dit déjà « une fois le chapitre 31 fini ».
3. La phrase « À venir » de `plan.json` n'a pas changé (penser avant de jouer).
4. Suite complète avant la publication (par la session principale).
