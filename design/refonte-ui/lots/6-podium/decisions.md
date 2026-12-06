# Lot « podium » : les trois médailles du podium des tournois

2026-12-06. Branche `claude/refonte-ui-fable-34282b`. Rien publié.

## Le défaut

Les trois médailles du podium portaient le même dessin, « 1-0 » : celui de la médaille
« Premier point » (`mp_victoire`, gagner une partie contre un membre), repeint en or, en
argent et en bronze par `tnMetaux` (`src/tournoi_ecrans.js`). Seule la couleur disait la place.
Relevé pendant le lot 5 ; Alexandre a demandé une planche de propositions « après le lot 5 ».

## Ce qu'Alexandre a choisi

| Question | Réponse | Planche |
| --- | --- | --- |
| Quel dessin pour les trois médailles : A le rang, B la coupe et le rang, C roi dame tour, D la pièce et son rang | **D, la pièce et son rang** | 27 |

Ce que la planche disait de chaque proposition :

| | A, le rang | B, la coupe et le rang | C, roi, dame, tour | D, la pièce et son rang |
| --- | --- | --- | --- | --- |
| Le rang écrit deux fois (médaille et marche) | oui | oui | non | oui |
| Dessin déjà porté par une médaille de la collection | non | non | oui : le roi (« Shâh mât », « Jour du roi »), la dame (« Vera », « Dame », « Jour de la dame »), la tour (« Rukh ») | non |

Essayé puis écarté avant la planche : le chiffre dans le laurier des médailles `days_1000` et
`defi_52`. Le laurier va déjà jusqu'à l'anneau ; avec un vrai vide autour, le chiffre tombe à
7 points de haut sur une médaille de 56, illisible sur téléphone.

## Ce qui est fait

- **Trois dessins** : le roi et 1 (or), la dame et 2 (argent), la tour et 3 (bronze). Les
  pièces sont celles du site, avec leurs contours ; les chiffres sont ceux du « 64 » du logo
  (JetBrains Mono 700), repris des dessins déjà vectorisés (`mp_victoire`, `cad_blitz`).
  La composition est celle des médailles à petit dessin (`design/badges/diagonale.js`, lot 3) :
  la pièce en bas à gauche, le chiffre en haut à droite, un vrai vide entre les deux.
- **Où ils vivent** : `src/badges-medailles.json`, sous `_podium_or`, `_podium_argent` et
  `_podium_bronze`, rangés après `_clavier`. Comme `_profil`, `_bilan` et `_clavier`, ce sont
  des médailles hors collection (nom en « _ ») : elles ne paraissent dans aucune liste.
  `dessins.js` les fabrique, `poser.js` les écrit (`--verifier` dit s'il manque quelque chose).
- **Le podium** : `tnMetaux` pose la médaille de chaque marche (`_podium_` + le métal) et ne
  repeint plus `mp_victoire`, qui garde son « 1-0 » en bronze dans la collection.
- **Rien d'autre ne bouge** : tailles (72 pour le premier, 56 pour les deux autres), noms,
  marches, place du podium, aux trois endroits où il paraît (la fenêtre de fin, l'écran de
  l'enseignant quand le tournoi est fini, « Montrer en grand »).
- **Nouveautés** : « Les médailles du podium », 10 langues, avec `attend: "tournois"` comme les
  deux autres entrées des tournois de cette branche.

## Mesuré

Les dessins (`dessins.json`, règle du lot 3 : au moins 2,6 de vide, anneau à 29,2) :

| | Or, le roi et 1 | Argent, la dame et 2 | Bronze, la tour et 3 |
| --- | --- | --- | --- |
| Vide entre la pièce et le chiffre | 7,3 | 6,6 | 3,3 |
| Taille du chiffre | 11 sur 17 | 11 sur 17,1 | 10,8 sur 17 |
| Taille de la pièce (case de 27 sur 34) | 27 sur 29,9 | 27 sur 26,9 | 27 sur 33,9 |
| Point le plus loin du centre | 27,6 | 27,1 | 29,1 |

La dame, plus large que haute, paraît plus petite que la tour : c'est la règle de la case,
dit sur la planche 27.

Dans le navigateur, sur le site construit (`scenes.js`, planche 28), téléphone de 360 et
ordinateur de 1280 :

| | Fenêtre de fin | Écran de l'enseignant | « Montrer en grand » |
| --- | --- | --- | --- |
| Médailles : le premier, les deux autres | 72 et 56 | 72 et 56 | 72 et 56 |
| Largeur du podium, téléphone puis ordinateur | 286 puis 318 | 310 puis 526 | 340 puis 520 |
| Place du podium, des noms et des marches | la même qu'avant | pas mesurée avant, code inchangé | la même qu'avant |
| Image identique à la proposition D de la planche 27 | oui | pas dans la planche 27 | oui |
| Page qui dépasse de l'écran | non | non | non |

`planche.js 28` s'arrête si une de ces lignes n'est plus vraie.

Tests ciblés (28 fichiers) : aucun échec. `check_tournois_ecrans` 88 (dont 6 pour le podium).
`check_rappel_jour` lisait la première nouveauté de la liste : il échouait dès qu'une autre
nouveauté du même jour passait devant. Sa version de la branche en ligne
(`worktree-animations-lot-2`, qui cherche l'entrée par son texte) est reprise telle quelle.

## Vu, pas touché

- Le rang est écrit deux fois, sur la médaille et sur la marche (dit sur la planche 27).
- La planche 27 était une question, montrée sur le site d'alors. Sa rangée « Aujourd'hui » se
  refait avec la variante H de `scenes.js` (le « 1-0 » dans les trois métaux) : `planche.js 27`.
- Le banc de captures (`src/mesure_planche_ui.js`) a reçu l'option `--echelle=2`, pour prendre
  l'ordinateur à 2 pixels par point (les médailles à la loupe étaient floues).

## Fichiers

- `src/tournoi_ecrans.js` : `tnMetaux()`.
- `src/badges-medailles.json` : `_podium_or`, `_podium_argent`, `_podium_bronze`.
- `src/tests/check_tournois_ecrans.js` : six vérifications du podium.
- `src/nouveautes.json` : « Les médailles du podium », 10 langues.
- `dessins.js`, `dessins.json`, `poser.js`, `scenes.js`, `planche.js`, `planches/27` et `28`.
