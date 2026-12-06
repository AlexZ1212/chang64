# Refonte UI, lot 3 « médailles » (6 décembre 2026)

Sur les 114 médailles qui portent un petit dessin, la pièce et le petit dessin ne se touchent plus : la pièce en bas à gauche, le petit dessin en haut à droite, un vrai vide entre les deux. Les cartes qui reprennent ces dessins changent avec elles.

## Ce qu'Alexandre a choisi

| Question | Réponse |
|---|---|
| La règle (passe 2, planche 3) | A : en diagonale, avec un vrai vide |
| Les cinq dessins plus larges que hauts (planche 16) | B : une case plus large (33 au lieu de 27), ils restent grands |
| Les trois cartes faites main, Contre l'ordinateur, En ligne, Pièges d'ouverture (planche 17) | La même règle |
| Les 114 médailles telles que montrées (planches 12 à 14) | Oui, applique |

## La règle

Elle est écrite dans `design/badges/diagonale.js`. Dans le dessin d'une médaille (boîte de 48) :

- le sujet (pièce, robot, livre, coupe) tient dans une case en bas à gauche, 27 de large sur 34 de haut, posé en bas. Un sujet plus large que haut a une case de 33 de large : il passe sous le petit dessin ;
- le petit dessin tient dans une case de 17 de côté, en haut à droite ;
- au moins 2,6 de vide entre les deux, mesuré sur ce que la médaille grave. Si le vide manque, le sujet rapetisse par pas de 6 % ;
- le tout est centré, puis agrandi pour la médaille ronde sans jamais passer sur l'anneau.

## Les mesures

| Quoi | Avant | Après |
|---|---|---|
| Vide entre les deux dessins | 0 à 8,7 (102 médailles sous 2,6, dont 3 qui se touchent) | 2,6 à 11,9 |
| Taille du petit dessin | 6 à 24,5 | 16,5 à 17,6 |
| Point le plus loin du centre | 23,8 à 29,2 | 26,5 à 29,2 (anneau à 29,2) |
| Sujets qui ont rapetissé pour tenir le vide | | 11 médailles, de 6 à 17 % |

Le vide n'est pas le même partout : la place des deux dessins est fixe, c'est leur forme qui fait varier le vide. Les pions grandissent (ils occupent la même case qu'un roi), les dames et les rois perdent un peu de largeur.

## Les cartes

Treize cartes reprennent le dessin d'une médaille à petit dessin : Finales, Travailler un motif, Erreurs en partie et dix tuiles de motifs. Elles changent avec la médaille. Avant, quatre de ces dessins dépassaient de leur boîte et étaient rognés au bord (Clouage, Déviation, Attaque double, Mat du couloir). Après, tous tiennent dedans, centrés.

Trois cartes sont dessinées à part dans `src/pictos_build.js` : Contre l'ordinateur, En ligne, Pièges d'ouverture. Leurs réglages sont calculés par `pictos_main.js` avec la même règle. Sur « Contre l'ordinateur », la puce était à 1,8 du cavalier ; elle est à 7,8.

Mesuré dans le navigateur, à 360 et à 1280 points : toutes les cartes à deux dessins sont centrées dans leur boîte, aucune ne dépasse, la page ne déborde pas, les 336 médailles de la liste font 54 points.

## Ce qui a changé dans le code

- `src/badges-medailles.json` et `design/badges/symboles.json` : les 114 dessins (écrits par `recomposer.js --ecrire`).
- `src/pictos_build.js` : les trois cartes faites main, et « Erreurs en partie » qui se pose telle quelle (la médaille est déjà centrée et haute de 44).
- `design/badges/diagonale.js` : la règle. `design/badges/ajuster.js` l'appelle pour toute médaille à petit dessin : une médaille future la suivra.
- `src/tests/check_medailles_vide.js` : garde la règle (vide, taille, centrage, stabilité).
- Nouveauté annoncée dans les 10 langues.

## Vu en passant, pas touché

- Carte « Exercices » de Résoudre : le dessin dépasse de sa boîte de 0,1 à droite et n'est pas centré (2,9 trop à droite).
- Tuile « Enfilade » : le dessin n'est pas centré en hauteur (1,7 trop haut).
- `design/badges/ajuster.js`, relancé sur tout le fichier, recale la médaille `milieu_fini` (elle n'était jamais passée par lui). Laissée telle quelle.

## Refaire

```
cd design/refonte-ui/lots/3-medailles
node recomposer.js              (mesure seulement ; --ecrire pour écrire dans le site)
node pictos_main.js             (réglages des trois cartes faites main)
node planche.js                 (planches 12 à 15)
node planche_cas.js             (planches 16 et 17)
cd src && node mesure_planche_ui.js --scenes-de=../design/refonte-ui/lots/3-medailles/scenes.js --largeurs=360,1280 --langues=fr --sortie=../design/refonte-ui/captures/lot3-medailles-apres
```

## Suite du 6 décembre : trois dessins remis au milieu (planche 19)

Demande d'Alexandre après le lot (« Occupe t'en quand tu as un moment »).

| Quoi | Avant | Après |
|---|---|---|
| Carte « Exercices » de Résoudre | milieu à 2,9 à droite et 1,4 trop bas, dépasse de 0,1 à droite | au milieu, dans sa boîte |
| Tuile « Enfilade » | 1,8 trop haut | au milieu |
| Tuile « Fourchette de pion » (même cause) | 0,5 trop haut | au milieu |
| Médaille « Bâtisseur » (`milieu_fini`) | marteau à 2,25 à droite et 0,75 trop haut | calée par `ajuster.js`, au milieu |

Comment : dans `src/pictos_build.js`, `glyphe(k, true)` garde le décalage qui met le dessin au milieu de sa médaille (il n'enlève que l'agrandissement propre à la médaille ronde). La carte « Exercices » et les douze tuiles de « Travailler un motif » passent par là ; dix tuiles avaient déjà un décalage nul et ne changent pas.

Contrôles : `check_medailles_vide` (3 de plus, 16 OK) ; mesuré aussi dans le navigateur (`scenes_centrage.js`).

Vu en mesurant, pas touché :

- huit autres pictos ont leur milieu à plus d'un demi-point du centre (planche 19, a à h) : Contre un ami (2,0 trop bas), Tes parties (1,6 à gauche), Règles du jeu (1,3 trop bas), Erreurs à revoir (1,2 à gauche), Composer une position, Charger une partie, Bibliothèque, Exercice du jour (moins de 1). Pour les deux flèches rondes, le rond est déjà au milieu : c'est la pointe qui dépasse. À trancher par Alexandre ;
- des dessins qui ne passent pas par `ajuster.js` (absents de `symboles.json`) sont un peu hauts ou bas dans leur boîte : `mb_top10` et `_profil` (2,2 trop haut), `mb_defi` (1,2 trop haut), `_bilan` (0,9 trop bas), `fete_0801` (0,75 trop haut).

Refaire : `cd src && node -r <pont des modules> ../design/refonte-ui/lots/3-medailles/centrage_mesure.js` (mesure des 34 pictos), puis `planche_centrage.js` (planche 19).

## « Contre un ami » : les deux pions au milieu (planche 20)

Réponse d'Alexandre à la question de la planche 19 : oui pour « Contre un ami », les sept autres restent tels quels.

Les deux pions remontent de 2 unités (`ami` dans `src/pictos_build.js`). Le même dessin sert à trois endroits, qui changent ensemble : la carte de Jouer, le carré des parties en cours, la ligne « Parties en cours » du menu.

| Mesuré dans le navigateur | Avant | Après |
|---|---|---|
| Milieu du dessin dans sa boîte de 48 | 2 trop bas | au milieu |
| Carré : vide au-dessus et au-dessous des pions | 19,5 et 16,9 | 18,2 et 18,2 |
| Menu : vide au-dessus et au-dessous des pions | 17,7 et 16 | 16,9 et 16,9 |

Dans le carré, la tête du pion de droite reste à plus de 8 points de la pastille du nombre. Contrôle : `check_medailles_vide` garde aussi « Contre un ami » au milieu. Refaire : `scenes_centrage.js` (groupe `ami`), puis `planche_ami.js`.
