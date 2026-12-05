# Ce qui reste à faire (chapitres 22 à 24)

## Fait
Plan du chemin, section 6, quatre badges, boss 23 battu par une nulle, coup des Noirs dit au lecteur d'écran, contrôles et test `check_chemin_defendre.js`.
L'annonce vaut pour toutes les leçons du site où l'application joue un coup, pas seulement pour ces chapitres.

Textes, badges et nouveauté dans les dix langues. Boss 22 au niveau 3 (réponse d'Alexandre du 03/12).

Contrôles du 03/12 au soir :
- `check_chemin_positions.js` en entier : 2146 OK, 0 échec. Le test vérifie maintenant un doute à la profondeur 17. En 23.2.1, Stockfish donnait 0 à Dd5 échec à la profondeur 12, à tort : -4,2 à la profondeur 17.
- 360 px dans les dix langues (`mesure-360.js`) : 1030 écrans, rien ne déborde.
- Boss 22 rejoué au niveau 3 : huit parties par niveau de joueur, voir le tableau.

Il ne reste rien à coder. La suite complète est à lancer avant la publication.

## Parties de boss
Le joueur est l'ordinateur du site. Pas de livre d'ouvertures, pas de pendule.

| Boss | Joueur | Parties | Victoires | Nulles | Défaites | Non finies |
|---|---|---|---|---|---|---|
| 22, ancien réglage (niveau 4, un cavalier de moins) | niveau 2 | 8 | 0 | 0 | 8 | 0 |
| 22, ancien réglage | niveau 3 | 3 | 1 | 0 | 1 | 1 |
| 22 (niveau 3, un cavalier de moins) | niveau 2 | 8 | 3 | 1 | 4 | 0 |
| 22 (niveau 3, un cavalier de moins) | niveau 3 | 8 | 8 | 0 | 0 | 0 |
| 23 (niveau 2, deux pions de moins chez toi) | niveau 2 | 12 | 5 | 1 | 6 | 0 |
| 24 (niveau 4, deux pions de moins) | niveau 3 | 9 | 3 | 0 | 6 | 0 |

Les séries des boss 23 et 24, et de l'ancien réglage, ont été arrêtées avant la fin pour laisser la machine à la suite complète. C'est peu de parties.
