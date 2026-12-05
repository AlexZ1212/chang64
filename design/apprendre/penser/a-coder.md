# Ce qui reste à faire (chapitres 25 à 27)

## Fait (05/12, après le QCM : A partout)
- `fabrique.js` écrit `src/chemin/revue.json`, `calculer.json`, `conclure.json` et la section 7 de `plan.json`, depuis `textes.js` et `langues/<code>.txt`, dans les dix langues (209 lignes par langue, mêmes cases citées que le français, 0 alerte).
- Retouches du 26 validées : 3.2 (« Les tours sont parties, ton fou reste… ») et 5.2 (la réponse Ce8, puis Fa3+), vérifiées par Stockfish et par `affirmations.js` (156 phrases vraies).
- Ligne du chemin : « À venir : le milieu de partie. », dans les dix langues.
- Quatre badges au catalogue (`badges-catalogue.js`), dans les dix langues (`badges-textes/<code>.json`), médailles (`badges-medailles.json`), badge de section `penser_fini` (`apprendre.js`).
- Nouveauté du 05/12 en tête de `src/nouveautes.json`, dix langues.
- `CHAPITRES_CONNUS` (`functions/api/groupe/regles.js`) : les trois chapitres. Rien n'est déployé.
- Boss dans `check_chemin_positions.js` : 25 niveau 3 sans un fou, 26 niveau 4 sans un cavalier, 27 niveau 3 sans une tour.
- Tests : `check_chemin_penser.js` (nouveau), `check_badges_apprendre.js`, `check_petits_points_2811.js` (314 badges visibles).
- 360 px dans les dix langues : `mesure-360.js` (port par `PORT=`), captures dans `captures/360/`.

## Boss rejoués (8 parties chacun, `boss-joues.js`, dossier `boss/`)
| Boss | Joueur niveau 2 | Joueur niveau 3 |
|---|---|---|
| 25 : niveau 3 sans un fou | 1 gagnée sur 8 | 7 gagnées, 1 arrêtée |
| 26 : niveau 4 sans un cavalier | 1 gagnée sur 8 | 5 gagnées, 2 nulles, 1 perdue |
| 27 : niveau 3 sans une tour (retenu) | 4 gagnées, 1 nulle, 3 perdues | 4 gagnées, 1 nulle, 3 perdues |
| 27 : niveau 4 sans une tour (écarté) | 2 gagnées, 1 nulle, 5 perdues | 3 gagnées, 3 nulles, 2 perdues |

Repère : boss 22 (Défendre), joueur niveau 2 : 3 sur 8, joueur niveau 3 : 8 sur 8. Le boss 27 reste le plus dur des trois pour un joueur de niveau 3 (huit parties seulement, l'écart entre les deux joueurs est dans le bruit) ; à revoir si Alexandre le trouve trop dur.

## Reste
- La suite complète, avant la publication, par la session principale.
