# Ce qui reste à faire (chapitres 22 à 24)

## Fait
Plan du chemin, section 6, quatre badges (français et anglais), boss 23 battu par une nulle, coup des Noirs dit au lecteur d'écran, contrôles et test `check_chemin_defendre.js`.
L'annonce vaut pour toutes les leçons du site où l'application joue un coup, pas seulement pour ces chapitres.

## Reste, après l'accord d'Alexandre sur le français des chapitres 23 et 24
1. `langues/<code>.txt` pour es, pt, de, ru, it, tr, pl, id : une ligne par texte, dans l'ordre de `textes.js` (182 textes). Puis `node design/apprendre/defendre/fabrique.js`.
2. Les quatre badges dans `src/badges-textes/` pour ces huit langues.
3. Une entrée en tête de `src/nouveautes.json`, dans les dix langues.

## Reste, quand la machine est libre
1. `check_chemin_positions.js` en entier (Stockfish). Un essai fait avant la fusion n'a trouvé qu'une erreur, corrigée depuis.
2. Les mesures à 360 px dans les dix langues (Chrome).
3. D'autres parties de boss, si Alexandre veut régler leur force.

## Parties de boss
Le joueur est l'ordinateur du site. Pas de livre d'ouvertures, pas de pendule.

| Boss | Joueur | Parties | Victoires | Nulles | Défaites | Non finies |
|---|---|---|---|---|---|---|
| 22 (niveau 4, un cavalier de moins) | niveau 2 | 8 | 0 | 0 | 8 | 0 |
| 22 | niveau 3 | 3 | 1 | 0 | 1 | 1 |
| 23 (niveau 2, deux pions de moins chez toi) | niveau 2 | 12 | 5 | 1 | 6 | 0 |
| 24 (niveau 4, deux pions de moins) | niveau 3 | 9 | 3 | 0 | 6 | 0 |

Les séries ont été arrêtées avant la fin pour laisser la machine à la suite complète. C'est peu de parties.
